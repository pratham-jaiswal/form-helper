import assert from "node:assert/strict";
import test from "node:test";
import {
  claimFormOperation,
  createStore,
  finishFormOperation,
  getFormOperation,
  setFormOperationId,
} from "../src/lib/store.ts";

test("binds creation operations to an owner and draft", () => {
  const store = createStore();
  assert.equal(store.claimOperation("operation", "user-a", "draft-a"), "new");
  assert.equal(store.claimOperation("operation", "user-a", "draft-a"), "existing");
  assert.equal(store.claimOperation("operation", "user-b", "draft-a"), "conflict");
  assert.equal(store.claimOperation("operation", "user-a", "draft-b"), "conflict");
  store.close();
});

test("persists and retrieves the created form only for its owner", () => {
  const store = createStore();
  store.claimOperation("operation", "user-a", "draft-a");
  store.setFormId("operation", "user-a", "form-123");
  assert.equal(store.getOperation("operation", "user-a").form_id, "form-123");
  assert.equal(store.getOperation("operation", "user-b"), undefined);
  store.close();
});

test("tracks operations in Redis with NX locking and owner isolation", async () => {
  const data = new Map();
  const mockRedis = {
    async get(key) {
      return data.get(key) ?? null;
    },
    async set(key, value, _mode, _ttl, nx) {
      if (nx === "NX" && data.has(key)) return null;
      data.set(key, value);
      return "OK";
    },
  };

  assert.equal(await claimFormOperation("op-1", "owner-a", "hash-1", mockRedis), "new");
  assert.equal(await claimFormOperation("op-1", "owner-a", "hash-1", mockRedis), "existing");
  assert.equal(await claimFormOperation("op-1", "owner-b", "hash-1", mockRedis), "conflict");

  await setFormOperationId("op-1", "owner-a", "form-xyz", mockRedis);
  await finishFormOperation("op-1", "owner-a", "complete", '{"formId":"form-xyz"}', mockRedis);

  const op = await getFormOperation("op-1", "owner-a", mockRedis);
  assert.equal(op?.form_id, "form-xyz");
  assert.equal(op?.state, "complete");
  assert.equal(await getFormOperation("op-1", "owner-b", mockRedis), undefined);
});
