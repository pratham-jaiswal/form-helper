import { z } from "zod";
import { getGoogleConfig } from "../../../../../lib/google-config.ts";
import { createGoogleClient } from "../../../../../lib/google-oauth.ts";
import { requestIdentity } from "../../../../../lib/request-auth.ts";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ formId: string }> }) {
  const identity = await requestIdentity(request, false);
  if (!identity) return Response.json({ error: "Not allowed" }, { status: 403 });
  const { formId } = await context.params;
  if (!/^[A-Za-z0-9_-]{10,256}$/.test(formId)) return Response.json({ error: "Invalid form" }, { status: 400 });

  try {
    const { loadGoogleCredentials, storeGoogleCredentials, withActiveDeviceLock } = await import("../../../../../lib/session.ts");
    const credentials = await loadGoogleCredentials();
    if (!credentials) return Response.json({ error: "Google account not connected" }, { status: 401 });
    return await withActiveDeviceLock(credentials.sub, async () => {

    const config = getGoogleConfig({ clientId: process.env.GCP_CLIENT_ID, clientSecret: process.env.GCP_CLIENT_SECRET, origin: process.env.SITE_URL, production: process.env.NODE_ENV === "production" });
    const client = createGoogleClient(config);
    client.setCredentials({ access_token: credentials.access_token, refresh_token: credentials.refresh_token, expiry_date: credentials.expiry_date });
    const access = await client.getAccessToken();
    if (!access.token) throw new Error("Google authorization expired");
    await storeGoogleCredentials({ ...credentials, access_token: access.token, expiry_date: client.credentials.expiry_date });

    async function googleGet(url: string) {
      const response = await fetch(url, { headers: { Authorization: `Bearer ${access.token}` }, cache: "no-store", signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error("Google request failed");
      return response.json();
    }

    const form = z.object({
      items: z.array(z.object({ itemId: z.string().optional(), title: z.string().optional() })).optional(),
    }).parse(await googleGet(`https://forms.googleapis.com/v1/forms/${encodeURIComponent(formId)}?fields=items/itemId,items/title`));

    const questionTitles = new Map<string, string>();
    for (const item of form.items ?? []) if (item.itemId) questionTitles.set(item.itemId, item.title ?? "Question");

    const payload = z.object({
      responses: z.array(z.object({
        responseId: z.string(),
        createTime: z.string().optional(),
        lastSubmittedTime: z.string().optional(),
        respondentEmail: z.string().optional(),
        answers: z.record(z.string(), z.object({
          textAnswers: z.object({ answers: z.array(z.object({ value: z.string().optional() })).optional() }).optional(),
          fileUploadAnswers: z.object({ answers: z.array(z.object({ fileId: z.string().optional(), fileName: z.string().optional() })).optional() }).optional(),
        })).optional(),
      })).optional(),
    }).parse(await googleGet(`https://forms.googleapis.com/v1/forms/${encodeURIComponent(formId)}/responses?pageSize=100`));

    const responses = (payload.responses ?? []).map((response) => {
      const values: Record<string, string[]> = {};
      for (const [questionId, answer] of Object.entries(response.answers ?? {})) {
        const title = questionTitles.get(questionId) ?? "Question";
        const textValues = answer.textAnswers?.answers?.map((value) => value.value).filter((value): value is string => typeof value === "string") ?? [];
        const fileValues = answer.fileUploadAnswers?.answers?.map((value) => value.fileName).filter((value): value is string => typeof value === "string") ?? [];
        values[title] = [...textValues, ...fileValues];
      }
      return { responseId: response.responseId, submittedAt: response.lastSubmittedTime ?? response.createTime ?? "", respondentEmail: response.respondentEmail ?? "", answers: values };
    });

    return Response.json({ count: responses.length, responses }, { headers: { "Cache-Control": "no-store" } });
    });
  } catch (error) {
    if (error instanceof Error && error.name === "DeviceInUseError") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return Response.json({ error: "Could not load responses" }, { status: 503 });
  }
}
