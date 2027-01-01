import assert from "node:assert/strict";
import test from "node:test";
import { getGoogleConfig } from "../src/lib/google-config.ts";

test("uses the documented local callback for the user's Google client", () => {
  const config = getGoogleConfig({ clientId: "id", clientSecret: "secret", production: false });
  assert.equal(config.redirectUri, "http://localhost:3000/api/auth/google/callback");
});

test("rejects missing credentials and insecure production origins", () => {
  assert.throws(() => getGoogleConfig({ clientId: "", clientSecret: "", production: false }));
  assert.throws(() => getGoogleConfig({ clientId: "id", clientSecret: "secret", origin: "http://example.com", production: true }));
});