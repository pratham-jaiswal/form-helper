type Operation = {
  id: string;
  owner: string;
  draft_hash: string;
  state: string;
  form_id: string | null;
  result: string | null;
  created: number;
};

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
      const cutoff = Date.now() - 7 * 86400000;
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