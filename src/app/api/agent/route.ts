import { z } from "zod";
import { agentRequestSchema } from "../../../lib/agent-request.ts";
import { lookupContacts, lookupGroups } from "../../../lib/google-lookup.ts";
import { translations, type Language } from "../../../lib/i18n.ts";
import { callAgent, OpenRouterError } from "../../../lib/openrouter.ts";
import { requestIdentity } from "../../../lib/request-auth.ts";
import { readJsonBody } from "../../../lib/request-body.ts";
import { isWorkspaceEmail } from "../../../lib/sharing-emails.ts";

export const runtime = "nodejs";

type SharingResult = {
  mode: "restricted" | "anyone" | "specific" | "group";
  recipients?: string[];
  group?: string | null;
};

type AgentResponse = Awaited<ReturnType<typeof callAgent>> & {
  sharing?: SharingResult | null;
};

function formatTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? vars[key] : match,
  );
}

/**
 * Enforces account-level sharing rules and resolves contact names and Google Group
 * queries into verified email addresses before returning the agent response.
 */
async function resolveSharingResult(
  result: AgentResponse,
  options: { isWorkspace: boolean; accessToken: string; accountEmail: string; language: Language },
): Promise<void> {
  if (!result.sharing) return;
  const copy = translations[options.language].agentSharing;

  if (!options.isWorkspace && result.sharing.mode === "group") {
    result.sharing = null;
    result.status = "needs_info";
    result.reply_to_user = copy.personalNoGroup;
    return;
  }

  if (result.sharing.mode === "specific") {
    const resolvedEmails: string[] = [];
    const resolvedNames: string[] = [];
    const missingNames: string[] = [];
    const ambiguousNames: { query: string; matches: { name: string; email: string }[] }[] = [];

    for (const rawEntry of result.sharing.recipients ?? []) {
      const entry = rawEntry.trim();
      if (!entry) continue;
      if (z.string().email().safeParse(entry).success) {
        resolvedEmails.push(entry.toLowerCase());
        continue;
      }
      try {
        const matches = await lookupContacts(options.accessToken, entry);
        if (matches.length === 1) {
          resolvedEmails.push(matches[0].email.trim().toLowerCase());
          resolvedNames.push(`${entry} (${matches[0].email})`);
        } else if (matches.length === 0) {
          missingNames.push(entry);
        } else {
          ambiguousNames.push({ query: entry, matches: matches.slice(0, 5) });
        }
      } catch {
        missingNames.push(entry);
      }
    }

    result.sharing.recipients = [...new Set(resolvedEmails)];

    if (missingNames.length > 0 || ambiguousNames.length > 0) {
      result.status = "needs_info";
      const parts: string[] = [];
      if (resolvedNames.length > 0) {
        parts.push(formatTemplate(copy.matchedContacts, { names: resolvedNames.join(", ") }));
      }
      for (const name of missingNames) {
        parts.push(formatTemplate(copy.missingContact, { name }));
      }
      for (const { query, matches } of ambiguousNames) {
        const formatted = matches.map((m) => (m.name ? `${m.name} <${m.email}>` : m.email)).join(", ");
        parts.push(formatTemplate(copy.ambiguousContact, { query, matches: formatted }));
      }
      result.reply_to_user = parts.join(" ");
    }
    return;
  }

  if (options.isWorkspace && result.sharing.mode === "group" && result.sharing.group) {
    const groupQuery = result.sharing.group.trim();
    if (!z.string().email().safeParse(groupQuery).success) {
      let groups: { name: string; email: string }[] = [];
      let lookupFailed = false;
      try {
        ({ groups } = await lookupGroups(options.accessToken, options.accountEmail));
      } catch {
        lookupFailed = true;
      }

      const needle = groupQuery.toLowerCase();
      const matches = groups.filter(
        (g) => g.name.toLowerCase().includes(needle) || g.email.toLowerCase().includes(needle),
      );

      if (matches.length === 1) {
        result.sharing.group = matches[0].email;
      } else {
        result.status = "needs_info";
        result.sharing.group = null;
        if (lookupFailed) {
          result.reply_to_user = formatTemplate(copy.groupLookupFailed, { query: groupQuery });
        } else if (matches.length > 1) {
          const formatted = matches.slice(0, 5).map((g) => (g.name ? `${g.name} <${g.email}>` : g.email)).join(", ");
          result.reply_to_user = formatTemplate(copy.ambiguousGroup, { query: groupQuery, matches: formatted });
        } else {
          const available = groups.slice(0, 5).map((g) => (g.name ? `${g.name} <${g.email}>` : g.email)).join(", ");
          result.reply_to_user = available
            ? formatTemplate(copy.missingGroupWithAvailable, { query: groupQuery, groups: available })
            : formatTemplate(copy.missingGroup, { query: groupQuery });
        }
      }
    }
  }
}

export async function POST(request: Request) {
  const identity = await requestIdentity(request);
  if (!identity) {
    return Response.json({ error: "Not allowed" }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return Response.json({ error: "Please check your message and try again." }, { status: 400 });
  }
  const parsed = agentRequestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Please check your message and try again." }, { status: 400 });
  const { DeviceInUseError, loadGoogleCredentials, withActiveDeviceLock } = await import("../../../lib/session.ts");
  const { withinRateLimit } = await import("../../../lib/rate-limit.ts");
  const credentials = await loadGoogleCredentials();
  if (!credentials) return Response.json({ error: "Please connect your Google account." }, { status: 401 });
  if (!(await withinRateLimit("agent", credentials.sub, 30, 60))) {
    return Response.json({ error: "Please wait a moment and try again." }, { status: 429 });
  }
  if (!process.env.OPENROUTER_API_KEY) return Response.json({ error: "The assistant is not set up yet." }, { status: 503 });
  const isWorkspace = isWorkspaceEmail(credentials.email);
  try {
    const result: AgentResponse = await withActiveDeviceLock(credentials.sub, () => callAgent({
      apiKey: process.env.OPENROUTER_API_KEY!,
      ...parsed.data,
      accountContext: { isWorkspace, currentSharing: parsed.data.sharing ?? null },
      models: process.env.OPENROUTER_CHAT_MODELS,
    }));
    await resolveSharingResult(result, {
      isWorkspace,
      accessToken: credentials.access_token,
      accountEmail: credentials.email,
      language: parsed.data.language,
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof DeviceInUseError) {
      return Response.json({ error: error.message, code: "device_in_use" }, { status: 409 });
    }
    if (error instanceof OpenRouterError) {
      const status = error.code === "unauthorized" ? 503 : error.code === "rate_limited" ? 429 : 502;
      return Response.json({ error: "The assistant is temporarily unavailable. Please try again.", code: error.code }, { status });
    }
    return Response.json({ error: "The assistant is temporarily unavailable. Please try again.", code: "unexpected" }, { status: 502 });
  }
}