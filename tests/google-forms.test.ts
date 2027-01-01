import { describe, expect, it } from "vitest";
import { buildFormUpdates, createGoogleForm } from "@/lib/google-forms";

describe("google-forms", () => {
  it("maps each supported question to the corresponding Google form item", () => {
    const updates = buildFormUpdates({
      title: "Registration",
      description: "Please reply",
      collectEmail: false,
      items: [
        { title: "Name", type: "SHORT_TEXT", required: true },
        { title: "About you", type: "PARAGRAPH", required: false },
        { title: "Day", type: "RADIO", required: true, options: ["Monday", "Tuesday"] },
        { title: "Interests", type: "CHECKBOX", required: false, options: ["Music", "Art"] },
      ],
    });
    expect(updates[0]).toMatchObject({ updateFormInfo: { info: { description: "Please reply" } } });
    expect(updates[1]).toMatchObject({ updateSettings: { settings: { emailCollectionType: "DO_NOT_COLLECT" } } });
    expect(updates[2]).toMatchObject({ createItem: { item: { questionItem: { question: { textQuestion: { paragraph: false } } } } } });
    expect(updates[3]).toMatchObject({ createItem: { item: { questionItem: { question: { textQuestion: { paragraph: true } } } } } });
    expect(updates[4]).toMatchObject({ createItem: { item: { questionItem: { question: { choiceQuestion: { type: "RADIO" } } } } } });
    expect(updates[5]).toMatchObject({
      createItem: { item: { questionItem: { question: { choiceQuestion: { options: [{ value: "Music" }, { value: "Art" }] } } } } },
    });
  });

  it("records the form ID before updating, publishing and checking it", async () => {
    const calls: Array<{ url: string; method: string; body?: unknown }> = [];
    const fetcher: typeof fetch = async (url, init) => {
      calls.push({ url: String(url), method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (calls.length === 1) return Response.json({ formId: "form-id-12345" });
      if (calls.length < 4) return Response.json({});
      return Response.json({
        responderUri: "https://docs.google.com/forms/d/e/example/viewform",
        publishSettings: { publishState: { isPublished: true, isAcceptingResponses: true } },
      });
    };
    let recorded = "";
    const result = await createGoogleForm(
      { title: "Registration", description: "", collectEmail: false, items: [{ title: "Name", type: "SHORT_TEXT", required: true }] },
      "test-token",
      false,
      (formId) => {
        recorded = formId;
        expect(calls).toHaveLength(1);
      },
      fetcher,
    );
    expect(calls[0].body).toEqual({ info: { title: "Registration", documentTitle: "Registration" } });
    expect(recorded).toBe("form-id-12345");
    expect(calls).toHaveLength(5);
    expect(result.formId).toBe(recorded);
    expect(result.sharing).toBe("restricted_or_unknown");
  });

  it("removes public responder permission when anyone-with-link is unchecked", async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const fetcher: typeof fetch = async (url, init) => {
      calls.push({ url: String(url), method: init?.method ?? "GET" });
      if (calls.length === 1) return Response.json({ formId: "form-id-12345" });
      if (calls.length === 2 || calls.length === 3 || calls.length === 5) return Response.json({});
      if (calls.length === 4) return Response.json({ permissions: [{ id: "permission-1", type: "anyone", role: "reader", view: "published" }] });
      if (calls.length === 6) {
        return Response.json({
          responderUri: "https://docs.google.com/forms/d/e/example/viewform",
          publishSettings: { publishState: { isPublished: true, isAcceptingResponses: true } },
        });
      }
      throw new Error("Unexpected request");
    };

    await createGoogleForm(
      { title: "Restricted", description: "", collectEmail: false, items: [{ title: "Name", type: "SHORT_TEXT", required: true }] },
      "test-token",
      false,
      () => {},
      fetcher,
    );

    const deleteCall = calls.find((call) => call.method === "DELETE");
    expect(deleteCall).toBeDefined();
    expect(deleteCall?.url).toMatch(/permission-1/);
    expect(calls.some((call) => call.url.includes("permissions") && call.method === "POST")).toBe(false);
  });

  it("does not repeat creation if an update fails", async () => {
    let requests = 0;
    let recorded = "";
    const fetcher: typeof fetch = async () => {
      requests++;
      return requests === 1 ? Response.json({ formId: "form-id-12345" }) : new Response("error", { status: 500 });
    };
    await expect(
      createGoogleForm(
        { title: "Registration", description: "", collectEmail: false, items: [{ title: "Name", type: "SHORT_TEXT", required: true }] },
        "test-token",
        false,
        (formId) => { recorded = formId; },
        fetcher,
      ),
    ).rejects.toThrow();
    expect(recorded).toBe("form-id-12345");
    expect(requests).toBe(2);
  });
});
