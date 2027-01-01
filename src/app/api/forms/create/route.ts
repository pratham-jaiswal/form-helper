import { createHash } from "node:crypto";
import { z } from "zod";
import { formSpecSchema } from "../../../../lib/form-spec.ts";
import { getGoogleConfig } from "../../../../lib/google-config.ts";
import { createGoogleForm } from "../../../../lib/google-forms.ts";
import { createGoogleClient } from "../../../../lib/google-oauth.ts";
import { requestIdentity } from "../../../../lib/request-auth.ts";
import { readJsonBody } from "../../../../lib/request-body.ts";
import { claimFormOperation, finishFormOperation, getFormOperation, setFormOperationId } from "../../../../lib/store.ts";

export const runtime = "nodejs";

const sharingSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("restricted") }),
  z.object({ mode: z.literal("anyone") }),
  z.object({ mode: z.literal("specific"), emails: z.array(z.string().email()).min(1).max(50).refine((emails) => new Set(emails.map((email) => email.toLowerCase())).size === emails.length) }),
  z.object({ mode: z.literal("group"), email: z.string().email() }),
]);

const requestSchema = z.strictObject({
  operationId: z.uuid(),
  form: formSpecSchema,
  anyoneWithLink: z.boolean().optional(),
  sharing: sharingSchema.optional(),
});

export async function POST(request: Request) {
  const identity = await requestIdentity(request);
  if (!identity) return Response.json({ error: "Not allowed" }, { status: 403 });
  let input: z.infer<typeof requestSchema>;
  try {
    input = requestSchema.parse(await readJsonBody(request));
  } catch {
    return Response.json({ error: "Please check your form and try again." }, { status: 400 });
  }
  try {
    const { DeviceInUseError, loadGoogleCredentials, storeGoogleCredentials, withActiveDeviceLock } = await import("../../../../lib/session.ts");
    const credentials = await loadGoogleCredentials();
    if (!credentials) return Response.json({ error: "Please connect your Google account." }, { status: 401 });
    return await withActiveDeviceLock(credentials.sub, async () => {
    const config = getGoogleConfig({ clientId: process.env.GCP_CLIENT_ID, clientSecret: process.env.GCP_CLIENT_SECRET, origin: process.env.SITE_URL, production: process.env.NODE_ENV === "production" });
    const client = createGoogleClient(config);
    client.setCredentials({ access_token: credentials.access_token, refresh_token: credentials.refresh_token, expiry_date: credentials.expiry_date });
    const access = await client.getAccessToken();
    if (!access.token) throw new Error("Google authorization expired");
    await storeGoogleCredentials({ ...credentials, access_token: access.token, expiry_date: client.credentials.expiry_date });
    const owner = credentials.sub;
    const sharing = input.sharing ?? (input.anyoneWithLink ? { mode: "anyone" as const } : { mode: "restricted" as const });
    const draftHash = createHash("sha256").update(JSON.stringify({ form: input.form, sharing })).digest("hex");
    const claim = await claimFormOperation(input.operationId, owner, draftHash);
    if (claim === "conflict") return Response.json({ error: "This form has changed. Please review it again." }, { status: 409 });
    if (claim === "existing") {
      const operation = await getFormOperation(input.operationId, owner);
      if (operation?.state === "complete" && operation.result) return Response.json(JSON.parse(operation.result));
      return Response.json({ error: "This form may already exist. Check Google Drive before trying again.", editUrl: operation?.form_id ? `https://docs.google.com/forms/d/${encodeURIComponent(operation.form_id)}/edit` : null }, { status: 409 });
    }
    try {
      const result = await createGoogleForm(input.form, access.token, sharing.mode === "anyone", (formId) => { void setFormOperationId(input.operationId, owner, formId); });
      if (sharing.mode === "specific" || sharing.mode === "group") {
        for (const email of sharing.mode === "specific" ? sharing.emails : [sharing.email]) {
          await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(result.formId)}/permissions?sendNotificationEmail=false&fields=id,emailAddress,type,role,view`, {
            method: "POST",
            headers: { Authorization: `Bearer ${access.token}`, "Content-Type": "application/json" },
            body: JSON.stringify({ type: sharing.mode === "group" ? "group" : "user", role: "reader", view: "published", emailAddress: email }),
            signal: AbortSignal.timeout(30000),
          }).then((response) => { if (!response.ok) throw new Error("Sharing failed"); });
        }
      }
      await finishFormOperation(input.operationId, owner, "complete", JSON.stringify(result));
      return Response.json(result, { headers: { "Cache-Control": "no-store" } });
    } catch {
      const operation = await getFormOperation(input.operationId, owner);
      await finishFormOperation(input.operationId, owner, "uncertain", null);
      return Response.json({ error: "This form may already exist. Check Google Drive before trying again.", editUrl: operation?.form_id ? `https://docs.google.com/forms/d/${encodeURIComponent(operation.form_id)}/edit` : null }, { status: 502 });
    }
    });
  } catch (error) {
    if (error instanceof Error && error.name === "DeviceInUseError") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return Response.json({ error: "Could not connect to Google. Please reconnect and try again." }, { status: 503 });
  }
}