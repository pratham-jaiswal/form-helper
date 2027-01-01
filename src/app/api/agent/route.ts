import { agentRequestSchema } from "../../../lib/agent-request.ts";
import { callAgent, OpenRouterError } from "../../../lib/openrouter.ts";
import { requestIdentity } from "../../../lib/request-auth.ts";
import { readJsonBody } from "../../../lib/request-body.ts";

export const runtime = "nodejs";

const requestCounts = new Map<string, { count: number; reset: number }>();

function withinRateLimit(identity: string): boolean {
  const now = Date.now();
  for (const [key, value] of requestCounts) if (value.reset <= now) requestCounts.delete(key);
  const current = requestCounts.get(identity);
  if (current && current.count >= 30) return false;
  if (!current && requestCounts.size >= 2000) return false;
  requestCounts.set(identity, current ? { ...current, count: current.count + 1 } : { count: 1, reset: now + 60000 });
  return true;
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
  const { loadGoogleCredentials } = await import("../../../lib/session.ts");
  const credentials = await loadGoogleCredentials();
  if (!credentials) return Response.json({ error: "Please connect your Google account." }, { status: 401 });
  if (!withinRateLimit(credentials.sub)) return Response.json({ error: "Please wait a moment and try again." }, { status: 429 });
  if (!process.env.OPENROUTER_API_KEY) return Response.json({ error: "The assistant is not set up yet." }, { status: 503 });
  try {
    const result = await callAgent({
      apiKey: process.env.OPENROUTER_API_KEY,
      ...parsed.data,
      models: process.env.OPENROUTER_CHAT_MODELS,
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof OpenRouterError) {
      const status = error.code === "unauthorized" ? 503 : error.code === "rate_limited" ? 429 : 502;
      return Response.json({ error: "The assistant is temporarily unavailable. Please try again.", code: error.code }, { status });
    }
    return Response.json({ error: "The assistant is temporarily unavailable. Please try again.", code: "unexpected" }, { status: 502 });
  }
}