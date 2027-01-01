import assert from "node:assert/strict";
import test from "node:test";
import { agentRequestSchema, isSameOrigin } from "../src/lib/agent-request.ts";

test("accepts a bounded conversation request", () => {
  assert.equal(agentRequestSchema.safeParse({ message: "Create a form", language: "en", history: [] }).success, true);
});

test("rejects unexpected fields and oversized histories", () => {
  const history = Array.from({ length: 7 }, () => ({ role: "user", content: "Hi" }));
  assert.equal(agentRequestSchema.safeParse({ message: "Hello", language: "en", history }).success, false);
  assert.equal(agentRequestSchema.safeParse({ message: "Hello", language: "en", apiKey: "not allowed" }).success, false);
});

test("requires an exact origin for state-changing requests", () => {
  assert.equal(isSameOrigin("http://localhost:3000", "http://localhost:3000"), true);
  assert.equal(isSameOrigin("http://localhost:3000.evil.test", "http://localhost:3000"), false);
  assert.equal(isSameOrigin(null, "http://localhost:3000"), false);
});