import { describe, expect, it } from "vitest";
import { POST as createPost } from "@/app/api/forms/create/route";
import { GET as listGet } from "@/app/api/forms/list/route";
import { GET as formGet, PATCH as formPatch } from "@/app/api/forms/[formId]/route";
import { GET as responsesGet } from "@/app/api/forms/[formId]/responses/route";

describe("forms routes", () => {
  it("forms create rejects cross-origin and malformed payloads", async () => {
    const cross = new Request("http://localhost:3000/api/forms/create", {
      method: "POST",
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect((await createPost(cross)).status).toBe(403);

    const badBody = new Request("http://localhost:3000/api/forms/create", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ operationId: "not-a-uuid" }),
    });
    expect((await createPost(badBody)).status).toBe(400);
  });

  it("forms list, get, patch, and responses validate host, origin, and formId", async () => {
    expect((await listGet(new Request("https://example.com/api/forms/list"))).status).toBe(403);

    const invalidIdGet = await formGet(new Request("http://localhost:3000/api/forms/bad"), {
      params: Promise.resolve({ formId: "bad" }),
    });
    expect(invalidIdGet.status).toBe(400);

    const invalidIdPatch = await formPatch(
      new Request("http://localhost:3000/api/forms/bad", {
        method: "PATCH",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ formId: "bad" }) },
    );
    expect(invalidIdPatch.status).toBe(400);

    const invalidIdResponses = await responsesGet(new Request("http://localhost:3000/api/forms/bad/responses"), {
      params: Promise.resolve({ formId: "bad" }),
    });
    expect(invalidIdResponses.status).toBe(400);
  });
});
