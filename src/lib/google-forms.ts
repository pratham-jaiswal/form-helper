import type { FormSpec } from "./form-spec.ts";
import { z } from "zod";

export function buildFormUpdates(form: FormSpec) {
  return [
    ...(form.description ? [{ updateFormInfo: { info: { description: form.description }, updateMask: "description" } }] : []),
    { updateSettings: { settings: { emailCollectionType: form.collectEmail ? "VERIFIED" : "DO_NOT_COLLECT" }, updateMask: "emailCollectionType" } },
    ...form.items.map((item, index) => {
      const question = item.type === "RADIO" || item.type === "CHECKBOX"
        ? { choiceQuestion: { type: item.type, options: item.options.map((value) => ({ value })) } }
        : { textQuestion: { paragraph: item.type === "PARAGRAPH" } };
      return {
        createItem: {
          item: { title: item.title, questionItem: { question: { required: item.required, ...question } } },
          location: { index },
        },
      };
    }),
  ];
}

export async function createGoogleForm(
  form: FormSpec,
  accessToken: string,
  anyoneWithLink: boolean,
  recordFormId: (formId: string) => void,
  fetcher: typeof fetch = fetch,
) {
  async function googleRequest(url: string, method: "GET" | "POST" | "DELETE", body?: unknown): Promise<unknown> {
    const response = await fetcher(url, {
      method,
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error("Google request failed");
    if (response.status === 204) return {};
    return response.json();
  }

  const created = z.object({ formId: z.string().regex(/^[A-Za-z0-9_-]{10,256}$/) }).parse(
    await googleRequest("https://forms.googleapis.com/v1/forms?unpublished=true", "POST", { info: { title: form.title, documentTitle: form.title } }),
  );
  recordFormId(created.formId);
  const formUrl = `https://forms.googleapis.com/v1/forms/${encodeURIComponent(created.formId)}`;
  await googleRequest(`${formUrl}:batchUpdate`, "POST", { requests: buildFormUpdates(form) });
  await googleRequest(`${formUrl}:setPublishSettings`, "POST", { publishSettings: { publishState: { isPublished: true, isAcceptingResponses: true } } });
  const permissions = z.object({ permissions: z.array(z.object({ id: z.string(), type: z.string(), role: z.string(), view: z.string().optional() })).default([]) }).parse(
    await googleRequest(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(created.formId)}/permissions?fields=permissions(id,type,role,view)&includePermissionsForView=published`, "GET"),
  );
  for (const permission of permissions.permissions) {
    if (permission.type === "anyone" && permission.role === "reader" && permission.view === "published") {
      if (anyoneWithLink) continue;
      await googleRequest(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(created.formId)}/permissions/${encodeURIComponent(permission.id)}`, "DELETE");
    }
  }
  if (anyoneWithLink) {
    const permission = z.object({ type: z.literal("anyone"), role: z.literal("reader"), view: z.literal("published") }).parse(
      await googleRequest(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(created.formId)}/permissions?fields=id,type,role,view`, "POST", { type: "anyone", role: "reader", view: "published" }),
    );
    if (!permission) throw new Error("Sharing could not be verified");
  }
  const completed = z.object({
    responderUri: z.url(),
    publishSettings: z.object({ publishState: z.object({ isPublished: z.literal(true), isAcceptingResponses: z.literal(true) }) }),
  }).parse(await googleRequest(formUrl, "GET"));
  const responderUrl = new URL(completed.responderUri);
  if (responderUrl.protocol !== "https:" || responderUrl.hostname !== "docs.google.com" || !responderUrl.pathname.startsWith("/forms/")) throw new Error("Invalid responder link");
  return {
    formId: created.formId,
    editUrl: `https://docs.google.com/forms/d/${encodeURIComponent(created.formId)}/edit`,
    responderUrl: completed.responderUri,
    sharing: anyoneWithLink ? "anyone_with_link" as const : "restricted_or_unknown" as const,
  };
}