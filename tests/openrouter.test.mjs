import assert from "node:assert/strict";
import test from "node:test";
import { callAgent } from "../src/lib/openrouter.ts";

const validOutput = {
  status: "ready_to_create",
  reply_to_user: "Your form is ready to review.",
  form_spec: {
    title: "Registration",
    description: "",
    items: [{ title: "Name", type: "SHORT_TEXT", required: true, options: [] }],
  },
};

test("falls back once on a temporary provider failure", async () => {
  const models = [];
  const fetcher = async (_url, init) => {
    models.push(JSON.parse(init.body).model);
    return models.length === 1
      ? new Response("Unavailable", { status: 503 })
      : Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
  };
  const result = await callAgent({
    apiKey: "test",
    message: "Make a form",
    language: "en",
    models: "openai/gpt-5.4-mini,openai/gpt-5.4-nano",
  }, fetcher);
  assert.deepEqual(models, ["openai/gpt-5.4-mini", "openai/gpt-5.4-nano"]);
  assert.equal(result.form_spec.items[0].title, "Name");
  assert.equal("options" in result.form_spec.items[0], false);
});

test("does not fall back on invalid credentials", async () => {
  let calls = 0;
  const fetcher = async () => {
    calls++;
    return new Response("Unauthorized", { status: 401 });
  };
  await assert.rejects(callAgent({ apiKey: "test", message: "Hello", language: "en" }, fetcher), { code: "unauthorized" });
  assert.equal(calls, 1);
});

test("includes only the most recent conversation turns", async () => {
  let request;
  const fetcher = async (_url, init) => {
    request = JSON.parse(init.body);
    return Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
  };
  const history = Array.from({ length: 8 }, (_, index) => ({ role: "user", content: `Turn ${index}` }));
  await callAgent({ apiKey: "test", message: "Finish", language: "en", history }, fetcher);
  const context = JSON.parse(request.messages[1].content);
  assert.equal(context.recent_conversation.length, 6);
  assert.equal(context.recent_conversation[0].content, "Turn 2");
});

test("uses a strict schema with every object property required", async () => {
  let schema;
  const fetcher = async (_url, init) => {
    schema = JSON.parse(init.body).response_format.json_schema.schema;
    return Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
  };
  await callAgent({ apiKey: "test", message: "Create a form", language: "en" }, fetcher);
  const checkSchema = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "object") {
      assert.deepEqual([...node.required].sort(), Object.keys(node.properties).sort());
      assert.equal(node.additionalProperties, false);
    }
    assert.equal("default" in node, false);
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(checkSchema);
      else checkSchema(value);
    }
  };
  checkSchema(schema);
});

test("rejects a ready response with an invalid choice question", async () => {
  const invalid = structuredClone(validOutput);
  invalid.form_spec.items[0] = { title: "Day", type: "RADIO", required: false, options: ["Monday"] };
  const fetcher = async () => Response.json({ choices: [{ message: { content: JSON.stringify(invalid) } }] });
  await assert.rejects(callAgent({ apiKey: "test", message: "Hello", language: "en" }, fetcher));
});

test("enables OpenRouter web plugin only when explicitly requested", async () => {
  const requests = [];
  const fetcher = async (_url, init) => {
    requests.push(JSON.parse(init.body));
    return Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
  };
  await callAgent({ apiKey: "test", message: "Find event questions", language: "en", webSearch: true }, fetcher);
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].plugins, [{ id: "web", engine: "exa", mode: "auto", max_results: 3 }]);
});

test("does not include OpenRouter web plugin when search is off", async () => {
  let sentPlugins;
  const fetcher = async (_url, init) => {
    sentPlugins = JSON.parse(init.body).plugins;
    return Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
  };
  await callAgent({ apiKey: "test", message: "Create a form", language: "en" }, fetcher);
  assert.equal(sentPlugins, undefined);
});