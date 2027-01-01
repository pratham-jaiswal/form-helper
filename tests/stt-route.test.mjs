import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/stt/route.ts";

test("rejects cross-origin STT requests", async () => {
  const request = new Request("http://localhost:3000/api/stt", {
    method: "POST",
    headers: { origin: "https://evil.example" },
  });
  const response = await POST(request);
  assert.equal(response.status, 403);
});

test("rejects STT requests from non-local hosts in development", async () => {
  const request = new Request("https://example.com/api/stt", {
    method: "POST",
    headers: { origin: "https://example.com" },
  });
  const response = await POST(request);
  assert.equal(response.status, 403);
});
