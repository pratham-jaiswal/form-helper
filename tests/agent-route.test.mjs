import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/agent/route.ts";

test("rejects requests from a different origin", async () => {
  const request = new Request("http://localhost:3000/api/agent", {
    method: "POST",
    headers: { origin: "https://example.com", "content-type": "application/json" },
    body: JSON.stringify({ message: "Hello", language: "en" }),
  });
  const response = await POST(request);
  assert.equal(response.status, 403);
});

test("rejects invalid requests without calling the model", async () => {
  const request = new Request("http://localhost:3000/api/agent", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "content-type": "application/json" },
    body: JSON.stringify({ message: "", language: "en" }),
  });
  const response = await POST(request);
  assert.equal(response.status, 400);
});