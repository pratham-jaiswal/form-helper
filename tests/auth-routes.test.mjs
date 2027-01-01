import assert from "node:assert/strict";
import test from "node:test";
import { POST as startPost } from "../src/app/api/auth/google/start/route.ts";
import { GET as callbackGet } from "../src/app/api/auth/google/callback/route.ts";
import { POST as disconnectPost } from "../src/app/api/auth/google/disconnect/route.ts";
import { GET as sessionGet } from "../src/app/api/auth/google/session/route.ts";

test("auth start rejects cross-origin and invalid access parameters", async () => {
  const cross = new Request("http://localhost:3000/api/auth/google/start", {
    method: "POST",
    headers: { origin: "https://evil.example" },
  });
  assert.equal((await startPost(cross)).status, 403);

  const badParam = new Request("http://localhost:3000/api/auth/google/start?access=invalid", {
    method: "POST",
    headers: { origin: "http://localhost:3000" },
  });
  assert.equal((await startPost(badParam)).status, 400);
});

test("auth callback, disconnect, and session reject non-local or cross-origin requests", async () => {
  const badCallback = new Request("https://example.com/api/auth/google/callback");
  assert.equal((await callbackGet(badCallback)).status, 403);

  const badDisconnect = new Request("http://localhost:3000/api/auth/google/disconnect", {
    method: "POST",
    headers: { origin: "https://evil.example" },
  });
  assert.equal((await disconnectPost(badDisconnect)).status, 403);

  const badSession = new Request("https://example.com/api/auth/google/session");
  assert.equal((await sessionGet(badSession)).status, 403);
});
