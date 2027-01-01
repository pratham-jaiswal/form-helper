import assert from "node:assert/strict";
import test from "node:test";
import { createStore } from "../src/lib/store.ts";

test("binds creation operations to an owner and draft", () => {
  const store = createStore(":memory:");
  assert.equal(store.claimOperation("operation", "user-a", "draft-a"), "new");
  assert.equal(store.claimOperation("operation", "user-a", "draft-a"), "existing");
  assert.equal(store.claimOperation("operation", "user-b", "draft-a"), "conflict");
  assert.equal(store.claimOperation("operation", "user-a", "draft-b"), "conflict");
  store.close();
});

test("persists and retrieves the created form only for its owner", () => {
  const store = createStore(":memory:");
  store.claimOperation("operation", "user-a", "draft-a");
  store.setFormId("operation", "user-a", "form-123");
  assert.equal(store.getOperation("operation", "user-a").form_id, "form-123");
  assert.equal(store.getOperation("operation", "user-b"), undefined);
  store.close();
});