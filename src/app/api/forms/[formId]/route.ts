import { z } from "zod";
import { formSpecSchema } from "../../../../lib/form-spec.ts";
import { getGoogleConfig } from "../../../../lib/google-config.ts";
import { createGoogleClient } from "../../../../lib/google-oauth.ts";
import { buildFormUpdates } from "../../../../lib/google-forms.ts";
import { requestIdentity } from "../../../../lib/request-auth.ts";
import { readJsonBody } from "../../../../lib/request-body.ts";

export const runtime = "nodejs";

const sharingSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("restricted") }),
  z.object({ mode: z.literal("anyone") }),
  z.object({ mode: z.literal("specific"), emails: z.array(z.string().email()).min(1).max(50).refine((emails) => new Set(emails.map((email) => email.toLowerCase())).size === emails.length) }),
  z.object({ mode: z.literal("group"), email: z.string().email() }),
]);

const updateSchema = z.strictObject({
  form: formSpecSchema,
  sharing: sharingSchema,
});

async function authorizedClient() {
  const { loadGoogleCredentials, storeGoogleCredentials } = await import("../../../../lib/session.ts");
  const credentials = await loadGoogleCredentials();
  if (!credentials) throw new Error("Google account not connected");
  const config = getGoogleConfig({
    clientId: process.env.GCP_CLIENT_ID,
    clientSecret: process.env.GCP_CLIENT_SECRET,
    origin: process.env.SITE_URL,
    production: process.env.NODE_ENV === "production",
  });
  const client = createGoogleClient(config);
  client.setCredentials({ access_token: credentials.access_token, refresh_token: credentials.refresh_token, expiry_date: credentials.expiry_date });
  const access = await client.getAccessToken();
  if (!access.token) throw new Error("Google authorization expired");
  await storeGoogleCredentials({ ...credentials, access_token: access.token, expiry_date: client.credentials.expiry_date });
  return { client, accessToken: access.token, config, sub: credentials.sub };
}

async function googleRequest(accessToken: string, url: string, method: "GET" | "POST" | "PATCH" | "DELETE", body?: unknown): Promise<unknown> {
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Google request failed");
  if (response.status === 204) return {};
  return response.json();
}

type GoogleFormItem = {
  title?: string;
  questionItem?: {
    question?: {
      required?: boolean;
      textQuestion?: { paragraph?: boolean };
      choiceQuestion?: { type?: string; options?: Array<{ value?: unknown }> };
    };
  };
};

type GoogleFormPayload = {
  info?: { title?: string; description?: string };
  settings?: { emailCollectionType?: string };
  items?: GoogleFormItem[];
  linkedSheetId?: string;
};

function parseForm(payload: GoogleFormPayload) {
  const info = payload.info ?? {};
  const items = Array.isArray(payload.items) ? payload.items : [];
  const formItems = items.flatMap((item) => {
    const question = item.questionItem?.question;
    if (!question) return [];
    if (question.textQuestion) {
      return [{ title: item.title ?? "", type: question.textQuestion.paragraph ? "PARAGRAPH" : "SHORT_TEXT", required: question.required === true }];
    }
    if (question.choiceQuestion) {
      const options = Array.isArray(question.choiceQuestion.options)
        ? question.choiceQuestion.options.map((option) => option.value).filter((value: unknown): value is string => typeof value === "string")
        : [];
      return [{ title: item.title ?? "", type: question.choiceQuestion.type === "CHECKBOX" ? "CHECKBOX" : "RADIO", required: question.required === true, options }];
    }
    return [];
  });
  return formSpecSchema.parse({ title: info.title ?? "Untitled form", description: typeof info.description === "string" ? info.description : "", collectEmail: payload.settings?.emailCollectionType === "VERIFIED", items: formItems });
}

export async function GET(request: Request, context: { params: Promise<{ formId: string }> }) {
  const identity = await requestIdentity(request, false);
  if (!identity) return Response.json({ error: "Not allowed" }, { status: 403 });
  const { formId } = await context.params;
  if (!/^[A-Za-z0-9_-]{10,256}$/.test(formId)) return Response.json({ error: "Invalid form" }, { status: 400 });

  try {
    const { withActiveDeviceLock } = await import("../../../../lib/session.ts");
    const { accessToken, sub } = await authorizedClient();
    return await withActiveDeviceLock(sub, async () => {
    const payload = await googleRequest(accessToken, `https://forms.googleapis.com/v1/forms/${encodeURIComponent(formId)}?fields=info,settings,items,responderUri,linkedSheetId`, "GET") as GoogleFormPayload;
    const form = parseForm(payload);

    const permissionsPayload = await googleRequest(
      accessToken,
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(formId)}/permissions?fields=permissions(id,emailAddress,type,role,view)&includePermissionsForView=published`,
      "GET",
    );
    const permissions = z.object({ permissions: z.array(z.object({ id: z.string(), emailAddress: z.string().optional(), type: z.string(), role: z.string(), view: z.string().optional() })).default([]) }).parse(permissionsPayload);
    const anyone = permissions.permissions.some((permission) => permission.type === "anyone" && permission.role === "reader" && permission.view === "published");
    const specificEmails = permissions.permissions.filter((permission) => permission.type === "user" && permission.role === "reader" && permission.view === "published" && permission.emailAddress).map((permission) => permission.emailAddress as string);
    const groupEmail = permissions.permissions.find((permission) => permission.type === "group" && permission.role === "reader" && permission.view === "published" && permission.emailAddress)?.emailAddress;

    return Response.json({
      form,
      formId,
      editUrl: `https://docs.google.com/forms/d/${encodeURIComponent(formId)}/edit`,
      responderUrl: `https://docs.google.com/forms/d/e/${encodeURIComponent(formId)}/viewform`,
      linkedSheetId: typeof payload.linkedSheetId === "string" ? payload.linkedSheetId : "",
      sharing: anyone ? { mode: "anyone" as const } : groupEmail ? { mode: "group" as const, emailAddress: groupEmail } : specificEmails.length ? { mode: "specific" as const, emails: specificEmails } : { mode: "restricted" as const },
    });
    });
  } catch (error) {
    if (error instanceof Error && error.name === "DeviceInUseError") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return Response.json({ error: "Could not load this form" }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ formId: string }> }) {
  const identity = await requestIdentity(request);
  if (!identity) return Response.json({ error: "Not allowed" }, { status: 403 });
  const { formId } = await context.params;
  if (!/^[A-Za-z0-9_-]{10,256}$/.test(formId)) return Response.json({ error: "Invalid form" }, { status: 400 });

  let input: z.infer<typeof updateSchema>;
  try {
    input = updateSchema.parse(await readJsonBody(request));
  } catch {
    return Response.json({ error: "Please check the form and sharing details." }, { status: 400 });
  }

  try {
    const { withActiveDeviceLock } = await import("../../../../lib/session.ts");
    const { accessToken, sub } = await authorizedClient();
    return await withActiveDeviceLock(sub, async () => {
    const existing = z.object({ items: z.array(z.object({ itemId: z.string().optional() })).optional() }).parse(
      await googleRequest(accessToken, `https://forms.googleapis.com/v1/forms/${encodeURIComponent(formId)}?fields=items/itemId`, "GET"),
    );

    const requests: unknown[] = [
      { updateFormInfo: { info: { title: input.form.title, description: input.form.description ?? "" }, updateMask: "title,description" } },
      { updateSettings: { settings: { emailCollectionType: input.form.collectEmail ? "VERIFIED" : "DO_NOT_COLLECT" }, updateMask: "emailCollectionType" } },
    ];
    for (let index = 0; index < (existing.items?.length ?? 0); index++) {
      requests.push({ deleteItem: { location: { index: 0 } } });
    }
    for (const [index, item] of buildFormUpdates(input.form).flatMap((update) => ("createItem" in update ? [update] : [])).entries()) {
      requests.push({ createItem: { item: item.createItem.item, location: { index } } });
    }

    await googleRequest(accessToken, `https://forms.googleapis.com/v1/forms/${encodeURIComponent(formId)}:batchUpdate`, "POST", { requests });
    await googleRequest(accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(formId)}`, "PATCH", { name: input.form.title });

    const permissionsPayload = await googleRequest(
      accessToken,
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(formId)}/permissions?fields=permissions(id,emailAddress,type,role,view)&includePermissionsForView=published`,
      "GET",
    );
    const permissions = z.object({ permissions: z.array(z.object({ id: z.string(), emailAddress: z.string().optional(), type: z.string(), role: z.string(), view: z.string().optional() })).default([]) }).parse(permissionsPayload);

    for (const permission of permissions.permissions) {
      if ((permission.type === "anyone" || permission.type === "user" || permission.type === "group") && permission.role === "reader" && permission.view === "published") {
        await googleRequest(accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(formId)}/permissions/${encodeURIComponent(permission.id)}`, "DELETE");
      }
    }

    if (input.sharing.mode === "anyone") {
      await googleRequest(accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(formId)}/permissions?fields=id,type,role,view`, "POST", { type: "anyone", role: "reader", view: "published" });
    }
    if (input.sharing.mode === "specific" || input.sharing.mode === "group") {
      const emails = input.sharing.mode === "specific" ? input.sharing.emails : [input.sharing.email];
      for (const email of emails) {
        await googleRequest(accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(formId)}/permissions?sendNotificationEmail=false&fields=id,emailAddress,type,role,view`, "POST", { type: input.sharing.mode === "group" ? "group" : "user", role: "reader", view: "published", emailAddress: email });
      }
    }

    return Response.json({
      formId,
      editUrl: `https://docs.google.com/forms/d/${encodeURIComponent(formId)}/edit`,
      responderUrl: `https://docs.google.com/forms/d/e/${encodeURIComponent(formId)}/viewform`,
      sharing: input.sharing,
    });
    });
  } catch (error) {
    if (error instanceof Error && error.name === "DeviceInUseError") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return Response.json({ error: "Could not update this form" }, { status: 503 });
  }
}
