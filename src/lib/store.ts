import { getRedis, redisKey } from "./redis.ts";

type Operation = {
  id: string;
  owner: string;
  draft_hash: string;
  state: string;
  form_id: string | null;
  result: string | null;
  created: number;
};

const OP_TTL_SECONDS = 7 * 86400;

export function createStore() {
  const operations = new Map<string, Operation>();

  return {
    claimOperation(id: string, owner: string, draftHash: string): "new" | "existing" | "conflict" {
      const existing = operations.get(id);
      if (!existing) {
        operations.set(id, { id, owner, draft_hash: draftHash, state: "creating", form_id: null, result: null, created: Date.now() });
        return "new";
      }
      return existing.owner === owner && existing.draft_hash === draftHash ? "existing" : "conflict";
    },
    getOperation(id: string, owner: string): Operation | undefined {
      const existing = operations.get(id);
      return existing?.owner === owner ? existing : undefined;
    },
    setFormId(id: string, owner: string, formId: string) {
      const existing = operations.get(id);
      if (existing && existing.owner === owner && existing.state === "creating") {
        existing.form_id = formId;
        existing.state = "updating";
      }
    },
    finishOperation(id: string, owner: string, state: "complete" | "uncertain", result: string | null) {
      const existing = operations.get(id);
      if (existing && existing.owner === owner) {
        existing.state = state;
        existing.result = result;
      }
    },
    prune() {
      const cutoff = Date.now() - OP_TTL_SECONDS * 1000;
      for (const [id, op] of operations) {
        if (op.created < cutoff) operations.delete(id);
      }
    },
    close() {
      operations.clear();
    },
  };
}

let store: ReturnType<typeof createStore> | undefined;

export function getStore() {
  if (!store) {
    store = createStore();
  }
  store.prune();
  return store;
}

function opKey(id: string) {
  return redisKey("op", id);
}

export type StoreRedis = {
  get: (key: string) => Promise<string | null>;
  set: {
    (key: string, value: string, mode: "EX", ttl: number): Promise<unknown>;
    (key: string, value: string, mode: "EX", ttl: number, nx: "NX"): Promise<unknown>;
  };
};

export async function claimFormOperation(
  id: string,
  owner: string,
  draftHash: string,
  redis: StoreRedis | null = getRedis(),
): Promise<"new" | "existing" | "conflict"> {
  if (!redis) return getStore().claimOperation(id, owner, draftHash);

  const initial: Operation = { id, owner, draft_hash: draftHash, state: "creating", form_id: null, result: null, created: Date.now() };
  const set = await redis.set(opKey(id), JSON.stringify(initial), "EX", OP_TTL_SECONDS, "NX");
  if (set === "OK") return "new";

  const raw = await redis.get(opKey(id));
  if (!raw) return "conflict";
  const existing = JSON.parse(raw) as Operation;
  return existing.owner === owner && existing.draft_hash === draftHash ? "existing" : "conflict";
}

export async function getFormOperation(
  id: string,
  owner: string,
  redis: StoreRedis | null = getRedis(),
): Promise<Operation | undefined> {
  if (!redis) return getStore().getOperation(id, owner);

  const raw = await redis.get(opKey(id));
  if (!raw) return undefined;
  const existing = JSON.parse(raw) as Operation;
  return existing.owner === owner ? existing : undefined;
}

export async function setFormOperationId(
  id: string,
  owner: string,
  formId: string,
  redis: StoreRedis | null = getRedis(),
) {
  if (!redis) {
    getStore().setFormId(id, owner, formId);
    return;
  }
  const existing = await getFormOperation(id, owner, redis);
  if (existing && existing.state === "creating") {
    existing.form_id = formId;
    existing.state = "updating";
    await redis.set(opKey(id), JSON.stringify(existing), "EX", OP_TTL_SECONDS);
  }
}

export async function finishFormOperation(
  id: string,
  owner: string,
  state: "complete" | "uncertain",
  result: string | null,
  redis: StoreRedis | null = getRedis(),
) {
  if (!redis) {
    getStore().finishOperation(id, owner, state, result);
    return;
  }
  const existing = await getFormOperation(id, owner, redis);
  if (existing) {
    existing.state = state;
    existing.result = result;
    await redis.set(opKey(id), JSON.stringify(existing), "EX", OP_TTL_SECONDS);
  }
}
