import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/tts/route.ts";

test("rejects cross-origin TTS requests", async () => {
  const request = new Request("http://localhost:3000/api/tts", {
    method: "POST",
    headers: { origin: "https://evil.example", "content-type": "application/json" },
    body: JSON.stringify({ text: "Hello", language: "en" }),
  });
  const response = await POST(request);
  assert.equal(response.status, 403);
});

test("rejects invalid TTS payloads", async () => {
  const request = new Request("http://localhost:3000/api/tts", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "content-type": "application/json" },
    body: JSON.stringify({ text: "", language: "en" }),
  });
  const response = await POST(request);
  assert.equal(response.status, 400);
});
