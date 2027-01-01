import assert from "node:assert/strict";
import test from "node:test";
import { buildFormUpdates, createGoogleForm } from "../src/lib/google-forms.ts";

test("maps each supported question to the corresponding Google form item", () => {
  const updates = buildFormUpdates({
    title: "Registration",
    description: "Please reply",
    items: [
      { title: "Name", type: "SHORT_TEXT", required: true },
      { title: "About you", type: "PARAGRAPH", required: false },
      { title: "Day", type: "RADIO", required: true, options: ["Monday", "Tuesday"] },
      { title: "Interests", type: "CHECKBOX", required: false, options: ["Music", "Art"] },
    ],
  });
  assert.equal(updates[0].updateFormInfo.info.description, "Please reply");
  assert.equal(updates[1].updateSettings.settings.emailCollectionType, "DO_NOT_COLLECT");
  assert.equal(updates[2].createItem.item.questionItem.question.textQuestion.paragraph, false);
  assert.equal(updates[3].createItem.item.questionItem.question.textQuestion.paragraph, true);
  assert.equal(updates[4].createItem.item.questionItem.question.choiceQuestion.type, "RADIO");
  assert.deepEqual(updates[5].createItem.item.questionItem.question.choiceQuestion.options, [{ value: "Music" }, { value: "Art" }]);
  assert.deepEqual(updates.slice(2).map((request) => request.createItem.location.index), [0, 1, 2, 3]);
});

test("records the form ID before updating, publishing and checking it", async () => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url: String(url), method: init.method });
    if (calls.length === 1) return Response.json({ formId: "form-id-12345" });
    if (calls.length < 4) return Response.json({});
    return Response.json({
      responderUri: "https://docs.google.com/forms/d/e/example/viewform",
      publishSettings: { publishState: { isPublished: true, isAcceptingResponses: true } },
    });
  };
  let recorded;
  const result = await createGoogleForm({
    title: "Registration", items: [{ title: "Name", type: "SHORT_TEXT", required: true }],
  }, "test-token", false, (formId) => { recorded = formId; assert.equal(calls.length, 1); }, fetcher);
  assert.equal(recorded, "form-id-12345");
  assert.equal(calls.length, 5);
  assert.equal(result.formId, recorded);
  assert.equal(result.sharing, "restricted_or_unknown");
});

test("removes public responder permission when anyone-with-link is unchecked", async () => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url: String(url), method: init.method, body: init.body ? JSON.parse(init.body) : undefined });
    if (calls.length === 1) return Response.json({ formId: "form-id-12345" });
    if (calls.length === 2) return Response.json({});
    if (calls.length === 3) return Response.json({});
    if (calls.length === 4) return Response.json({ permissions: [{ id: "permission-1", type: "anyone", role: "reader", view: "published" }] });
    if (calls.length === 5) return Response.json({});
    if (calls.length === 6) return Response.json({ responderUri: "https://docs.google.com/forms/d/e/example/viewform", publishSettings: { publishState: { isPublished: true, isAcceptingResponses: true } } });
    throw new Error("Unexpected request");
  };

  await createGoogleForm({
    title: "Restricted", items: [{ title: "Name", type: "SHORT_TEXT", required: true }],
  }, "test-token", false, () => {}, fetcher);

  const deleteCall = calls.find((call) => call.method === "DELETE");
  assert.ok(deleteCall);
  assert.match(deleteCall.url, /permission-1/);
  assert.equal(calls.some((call) => call.url.includes("permissions" ) && call.method === "POST"), false);
});

test("does not repeat creation if an update fails", async () => {
  let requests = 0;
  let recorded;
  const fetcher = async () => {
    requests++;
    return requests === 1 ? Response.json({ formId: "form-id-12345" }) : new Response("error", { status: 500 });
  };
  await assert.rejects(createGoogleForm({
    title: "Registration", items: [{ title: "Name", type: "SHORT_TEXT", required: true }],
  }, "test-token", false, (formId) => { recorded = formId; }, fetcher));
  assert.equal(recorded, "form-id-12345");
  assert.equal(requests, 2);
});