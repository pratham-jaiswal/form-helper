import assert from "node:assert/strict";
import test from "node:test";
import { readJsonBody } from "../src/lib/request-body.ts";

test("parses valid JSON within byte limit", async () => {
  const req = new Request("http://localhost:3000/api/test", {
    method: "POST",
    body: JSON.stringify({ hello: "world" }),
  });
  assert.deepEqual(await readJsonBody(req), { hello: "world" });
});

test("rejects invalid JSON and oversized bodies", async () => {
  const bad = new Request("http://localhost:3000/api/test", { method: "POST", body: "{bad" });
  await assert.rejects(readJsonBody(bad));

  const big = new Request("http://localhost:3000/api/test", {
    method: "POST",
    body: JSON.stringify({ text: "x".repeat(500) }),
  });
  await assert.rejects(readJsonBody(big, 100));
});
