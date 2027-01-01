import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/google/lookup/route.ts";

test("rejects cross-origin lookup requests", async () => {
  const response = await POST(new Request("http://localhost:3000/api/google/lookup", {
    method: "POST",
    headers: { origin: "https://example.com", "content-type": "application/json" },
    body: JSON.stringify({ kind: "contacts", query: "test" }),
  }));
  assert.equal(response.status, 403);
});

test("rejects unbounded or unrecognized lookup requests", async () => {
  for (const body of [{ kind: "contacts", query: "x".repeat(101) }, { kind: "groups", account: "other@example.com" }, { kind: "other" }]) {
    const response = await POST(new Request("http://localhost:3000/api/google/lookup", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify(body),
    }));
    assert.equal(response.status, 400);
  }
});