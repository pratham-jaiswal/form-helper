import { describe, expect, it } from "vitest";
import { callAgent } from "@/lib/openrouter";

const validOutput = {
  status: "ready_to_create",
  reply_to_user: "Your form is ready to review.",
  form_spec: {
    title: "Registration",
    description: "",
    items: [{ title: "Name", type: "SHORT_TEXT", required: true, options: [] }],
  },
};

describe("openrouter callAgent", () => {
  it("falls back once on a temporary provider failure", async () => {
    const models: string[] = [];
    const fetcher: typeof fetch = async (_url, init) => {
      models.push(JSON.parse(String(init?.body)).model);
      return models.length === 1
        ? new Response("Unavailable", { status: 503 })
        : Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
    };
    const result = await callAgent(
      { apiKey: "test", message: "Make a form", language: "en", models: "openai/gpt-5.4-mini,openai/gpt-5.4-nano" },
      fetcher,
    );
    expect(models).toEqual(["openai/gpt-5.4-mini", "openai/gpt-5.4-nano"]);
    expect(result.form_spec?.items[0].title).toBe("Name");
    expect("options" in (result.form_spec?.items[0] ?? {})).toBe(false);
  });

  it("does not fall back on invalid credentials", async () => {
    let calls = 0;
    const fetcher: typeof fetch = async () => {
      calls++;
      return new Response("Unauthorized", { status: 401 });
    };
    await expect(callAgent({ apiKey: "test", message: "Hello", language: "en" }, fetcher)).rejects.toMatchObject({
      code: "unauthorized",
    });
    expect(calls).toBe(1);
  });

  it("includes only the most recent conversation turns", async () => {
    let requestBody: { messages: Array<{ content: string }> } | undefined;
    const fetcher: typeof fetch = async (_url, init) => {
      requestBody = JSON.parse(String(init?.body));
      return Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
    };
    const history = Array.from({ length: 8 }, (_, index) => ({ role: "user" as const, content: `Turn ${index}` }));
    const result = await callAgent({ apiKey: "test", message: "Finish", language: "en", history }, fetcher);
    const context = JSON.parse(requestBody!.messages[1].content);
    expect(context.recent_conversation).toHaveLength(6);
    expect(context.recent_conversation[0].content).toBe("Turn 2");
    expect(typeof context.conversation_summary).toBe("string");
    expect(result.summary).toBe(context.conversation_summary);
  });

  it("uses a strict schema with every object property required", async () => {
    let schema: Record<string, unknown> | undefined;
    const fetcher: typeof fetch = async (_url, init) => {
      schema = JSON.parse(String(init?.body)).response_format.json_schema.schema;
      return Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
    };
    await callAgent({ apiKey: "test", message: "Create a form", language: "en" }, fetcher);
    const checkSchema = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const obj = node as Record<string, unknown>;
      if (obj.type === "object") {
        expect([...(obj.required as string[])].sort()).toEqual(Object.keys(obj.properties as object).sort());
        expect(obj.additionalProperties).toBe(false);
      }
      expect("default" in obj).toBe(false);
      for (const value of Object.values(obj)) {
        if (Array.isArray(value)) value.forEach(checkSchema);
        else checkSchema(value);
      }
    };
    checkSchema(schema);
  });

  it("rejects a ready response with an invalid choice question", async () => {
    const invalid = structuredClone(validOutput) as {
      status: string;
      reply_to_user: string;
      form_spec: { title: string; description: string; items: Array<{ title: string; type: string; required: boolean; options: string[] }> };
    };
    invalid.form_spec.items[0] = { title: "Day", type: "RADIO", required: false, options: ["Monday"] };
    const fetcher: typeof fetch = async () => Response.json({ choices: [{ message: { content: JSON.stringify(invalid) } }] });
    await expect(callAgent({ apiKey: "test", message: "Hello", language: "en" }, fetcher)).rejects.toThrow();
  });

  it("enables OpenRouter web plugin only when explicitly requested", async () => {
    const requests: Array<{ plugins?: unknown }> = [];
    const fetcher: typeof fetch = async (_url, init) => {
      requests.push(JSON.parse(String(init?.body)));
      return Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
    };
    await callAgent({ apiKey: "test", message: "Find event questions", language: "en", webSearch: true }, fetcher);
    expect(requests).toHaveLength(1);
    expect(requests[0].plugins).toEqual([{ id: "web", engine: "exa", mode: "auto", max_results: 3 }]);
  });

  it("does not include OpenRouter web plugin when search is off", async () => {
    let sentPlugins: unknown;
    const fetcher: typeof fetch = async (_url, init) => {
      sentPlugins = JSON.parse(String(init?.body)).plugins;
      return Response.json({ choices: [{ message: { content: JSON.stringify(validOutput) } }] });
    };
    await callAgent({ apiKey: "test", message: "Create a form", language: "en" }, fetcher);
    expect(sentPlugins).toBeUndefined();
  });
});
