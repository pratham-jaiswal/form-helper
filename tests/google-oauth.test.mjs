import assert from "node:assert/strict";
import test from "node:test";
import { getAuthorizationUrl, validOAuthState } from "../src/lib/google-oauth.ts";

test("requests form, contact, and group scopes together on initial sign-in", () => {
  const url = new URL(getAuthorizationUrl(
    { clientId: "client", clientSecret: "secret", origin: "http://localhost:3000", redirectUri: "http://localhost:3000/api/auth/google/callback" },
    "random-state",
    "test-challenge",
  ));
  assert.equal(url.searchParams.get("state"), "random-state");
  assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:3000/api/auth/google/callback");
  assert.equal(url.searchParams.get("code_challenge"), "test-challenge");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.ok(url.searchParams.get("scope").includes("https://www.googleapis.com/auth/drive.file"));
  assert.ok(url.searchParams.get("scope").includes("https://www.googleapis.com/auth/contacts.readonly"));
  assert.ok(url.searchParams.get("scope").includes("https://www.googleapis.com/auth/admin.directory.group.readonly"));
  assert.equal(url.searchParams.get("access_type"), "offline");
});

test("requests only the selected optional lookup permission", () => {
  const config = { clientId: "client", clientSecret: "secret", origin: "http://localhost:3000", redirectUri: "http://localhost:3000/api/auth/google/callback" };
  const contacts = new URL(getAuthorizationUrl(config, "state", "challenge", "contacts"));
  const groups = new URL(getAuthorizationUrl(config, "state", "challenge", "groups"));
  assert.ok(contacts.searchParams.get("scope").includes("https://www.googleapis.com/auth/contacts.readonly"));
  assert.equal(contacts.searchParams.get("scope").includes("https://www.googleapis.com/auth/admin.directory.group.readonly"), false);
  assert.ok(groups.searchParams.get("scope").includes("https://www.googleapis.com/auth/admin.directory.group.readonly"));
  assert.equal(groups.searchParams.get("scope").includes("https://www.googleapis.com/auth/contacts.readonly"), false);
  assert.equal(contacts.searchParams.get("include_granted_scopes"), "true");
});

test("accepts OAuth callbacks only for the initiating user and unexpired state", () => {
  const pending = { state: "correct", owner: "user-a", verifier: "verifier", expires: Date.now() + 1000 };
  assert.equal(validOAuthState(pending, "correct", "user-a"), true);
  assert.equal(validOAuthState(pending, "wrong", "user-a"), false);
  assert.equal(validOAuthState(pending, "correct", "user-b"), false);
  assert.equal(validOAuthState({ ...pending, expires: 0 }, "correct", "user-a"), false);
});