import assert from "node:assert/strict";
import test from "node:test";
import { requestIdentity } from "../src/lib/request-auth.ts";

test("allows local development requests from localhost", async () => {
  const request = new Request("http://localhost:3000/api/agent", {
    headers: { origin: "http://localhost:3000" },
  });
  assert.equal(await requestIdentity(request), "session-user");
});

test("denies local requests from a non-local host", async () => {
  const request = new Request("https://example.com/api/agent", {
    headers: { origin: "http://localhost:3000" },
  });
  assert.equal(await requestIdentity(request), null);
});

test("denies state-changing requests from a mismatched origin", async () => {
  const request = new Request("http://localhost:3000/api/agent", {
    method: "POST",
    headers: { origin: "https://evil.example" },
  });
  assert.equal(await requestIdentity(request), null);
});
