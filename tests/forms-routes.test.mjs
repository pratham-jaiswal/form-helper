import assert from "node:assert/strict";
import test from "node:test";
import { POST as createPost } from "../src/app/api/forms/create/route.ts";
import { GET as listGet } from "../src/app/api/forms/list/route.ts";
import { GET as formGet, PATCH as formPatch } from "../src/app/api/forms/[formId]/route.ts";
import { GET as responsesGet } from "../src/app/api/forms/[formId]/responses/route.ts";

test("forms create rejects cross-origin and malformed payloads", async () => {
  const cross = new Request("http://localhost:3000/api/forms/create", {
    method: "POST",
    headers: { origin: "https://evil.example", "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal((await createPost(cross)).status, 403);

  const badBody = new Request("http://localhost:3000/api/forms/create", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "content-type": "application/json" },
    body: JSON.stringify({ operationId: "not-a-uuid" }),
  });
  assert.equal((await createPost(badBody)).status, 400);
});

test("forms list, get, patch, and responses validate host, origin, and formId", async () => {
  assert.equal((await listGet(new Request("https://example.com/api/forms/list"))).status, 403);

  const invalidIdGet = await formGet(new Request("http://localhost:3000/api/forms/bad"), {
    params: Promise.resolve({ formId: "bad" }),
  });
  assert.equal(invalidIdGet.status, 400);

  const invalidIdPatch = await formPatch(
    new Request("http://localhost:3000/api/forms/bad", {
      method: "PATCH",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({}),
    }),
    { params: Promise.resolve({ formId: "bad" }) },
  );
  assert.equal(invalidIdPatch.status, 400);

  const invalidIdResponses = await responsesGet(new Request("http://localhost:3000/api/forms/bad/responses"), {
    params: Promise.resolve({ formId: "bad" }),
  });
  assert.equal(invalidIdResponses.status, 400);
});
