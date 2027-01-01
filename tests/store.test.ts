import { describe, expect, it } from "vitest";
import {
  claimFormOperation,
  createStore,
  finishFormOperation,
  getFormOperation,
  setFormOperationId,
  type StoreRedis,
} from "@/lib/store";

describe("store", () => {
  it("binds creation operations to an owner and draft", () => {
    const store = createStore();
    expect(store.claimOperation("operation", "user-a", "draft-a")).toBe("new");
    expect(store.claimOperation("operation", "user-a", "draft-a")).toBe("existing");
    expect(store.claimOperation("operation", "user-b", "draft-a")).toBe("conflict");
    expect(store.claimOperation("operation", "user-a", "draft-b")).toBe("conflict");
    store.close();
  });

  it("persists and retrieves the created form only for its owner", () => {
    const store = createStore();
    store.claimOperation("operation", "user-a", "draft-a");
    store.setFormId("operation", "user-a", "form-123");
    expect(store.getOperation("operation", "user-a")?.form_id).toBe("form-123");
    expect(store.getOperation("operation", "user-b")).toBeUndefined();
    store.close();
  });

  it("tracks operations in Redis with NX locking and owner isolation", async () => {
    const data = new Map<string, string>();
    const mockRedis: StoreRedis = {
      async get(key) {
        return data.get(key) ?? null;
      },
      async set(key: string, value: string, _mode: "EX", _ttl: number, nx?: "NX") {
        if (nx === "NX" && data.has(key)) return null;
        data.set(key, value);
        return "OK";
      },
    };

    expect(await claimFormOperation("op-1", "owner-a", "hash-1", mockRedis)).toBe("new");
    expect(await claimFormOperation("op-1", "owner-a", "hash-1", mockRedis)).toBe("existing");
    expect(await claimFormOperation("op-1", "owner-b", "hash-1", mockRedis)).toBe("conflict");

    await setFormOperationId("op-1", "owner-a", "form-xyz", mockRedis);
    await finishFormOperation("op-1", "owner-a", "complete", '{"formId":"form-xyz"}', mockRedis);

    const op = await getFormOperation("op-1", "owner-a", mockRedis);
    expect(op?.form_id).toBe("form-xyz");
    expect(op?.state).toBe("complete");
    expect(await getFormOperation("op-1", "owner-b", mockRedis)).toBeUndefined();
  });
});
