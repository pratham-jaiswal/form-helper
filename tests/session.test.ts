import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieSession: {
  id?: string;
  credentials?: unknown;
  save: () => Promise<void>;
  destroy: () => void;
} = {
  save: vi.fn(async () => {}),
  destroy: vi.fn(() => {
    delete cookieSession.id;
    delete cookieSession.credentials;
  }),
};

const redisStore = new Map<string, string>();
let mockRedisClient: {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<string>;
  del: (key: string) => Promise<number>;
} | null = null;

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({})),
}));

vi.mock("iron-session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("iron-session")>();
  return {
    ...actual,
    getIronSession: vi.fn(async () => cookieSession),
  };
});

vi.mock("@/lib/redis", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/redis")>();
  return {
    ...actual,
    getRedis: () => mockRedisClient,
  };
});

const { storeGoogleCredentials, loadGoogleCredentials, clearGoogleSession, withActiveDeviceLock, DeviceInUseError } = await import("@/lib/session");

describe("session storage", () => {
  beforeEach(() => {
    process.env.SESSION_SECRET = "0123456789abcdef0123456789abcdef";
    redisStore.clear();
    cookieSession.destroy();
    vi.clearAllMocks();
  });

  it("stores and loads credentials in cookie-only mode when Redis is unset", async () => {
    mockRedisClient = null;
    await storeGoogleCredentials({
      access_token: "acc-1",
      refresh_token: "ref-1",
      sub: "sub-1",
      email: "user@example.com",
    });
    const loaded = await loadGoogleCredentials();
    expect(loaded?.email).toBe("user@example.com");
    expect(loaded?.access_token).toBe("acc-1");
  });

  it("seals credentials in Redis and deletes them on clearGoogleSession", async () => {
    mockRedisClient = {
      async get(key) {
        return redisStore.get(key) ?? null;
      },
      async set(key, value) {
        redisStore.set(key, value);
        return "OK";
      },
      async del(key) {
        return redisStore.delete(key) ? 1 : 0;
      },
    };

    await storeGoogleCredentials({
      access_token: "acc-2",
      sub: "sub-2",
      email: "redis@example.com",
    });

    expect(typeof cookieSession.id).toBe("string");
    expect(cookieSession.credentials).toBeUndefined();
    const rawInRedis = redisStore.get(`formhelper:local:session:${String(cookieSession.id)}`);
    expect(rawInRedis).toBeDefined();
    expect(rawInRedis).not.toContain("acc-2");

    const loaded = await loadGoogleCredentials();
    expect(loaded?.email).toBe("redis@example.com");

    await clearGoogleSession();
    expect(redisStore.size).toBe(0);
    expect(await loadGoogleCredentials()).toBeNull();
  });

  it("allows up to 2 devices per account and invalidates oldest on 3rd login", async () => {
    mockRedisClient = {
      async get(key) {
        return redisStore.get(key) ?? null;
      },
      async set(key, value) {
        redisStore.set(key, value);
        return "OK";
      },
      async del(key) {
        return redisStore.delete(key) ? 1 : 0;
      },
    };

    // Device 1 logs in
    cookieSession.id = "dev-1";
    await storeGoogleCredentials({ access_token: "acc-1", sub: "sub-multi", email: "m@example.com" });

    // Device 2 logs in
    cookieSession.id = "dev-2";
    await storeGoogleCredentials({ access_token: "acc-2", sub: "sub-multi", email: "m@example.com" });

    // Both Device 1 and Device 2 are valid
    cookieSession.id = "dev-1";
    expect((await loadGoogleCredentials())?.access_token).toBe("acc-1");
    cookieSession.id = "dev-2";
    expect((await loadGoogleCredentials())?.access_token).toBe("acc-2");

    // Device 3 logs in -> Device 1 (oldest) is invalidated
    cookieSession.id = "dev-3";
    await storeGoogleCredentials({ access_token: "acc-3", sub: "sub-multi", email: "m@example.com" });

    cookieSession.id = "dev-1";
    expect(await loadGoogleCredentials()).toBeNull();
    cookieSession.id = "dev-2";
    expect((await loadGoogleCredentials())?.access_token).toBe("acc-2");
    cookieSession.id = "dev-3";
    expect((await loadGoogleCredentials())?.access_token).toBe("acc-3");
  });

  it("enforces one active device at a time via withActiveDeviceLock", async () => {
    mockRedisClient = {
      async get(key) {
        return redisStore.get(key) ?? null;
      },
      async set(key, value) {
        redisStore.set(key, value);
        return "OK";
      },
      async del(key) {
        return redisStore.delete(key) ? 1 : 0;
      },
    };

    cookieSession.id = "dev-a";
    let markEntered!: () => void;
    const entered = new Promise<void>((resolve) => {
      markEntered = resolve;
    });
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const firstTask = withActiveDeviceLock("sub-lock", async () => {
      markEntered();
      await firstGate;
      return "done-a";
    });
    await entered;

    // While dev-a holds the lock, dev-b is rejected
    cookieSession.id = "dev-b";
    await expect(withActiveDeviceLock("sub-lock", async () => "done-b")).rejects.toBeInstanceOf(DeviceInUseError);

    // Same device dev-a is allowed
    cookieSession.id = "dev-a";
    await expect(withActiveDeviceLock("sub-lock", async () => "same-a")).resolves.toBe("same-a");

    releaseFirst();
    await expect(firstTask).resolves.toBe("done-a");

    // Once released, dev-b can acquire the lock
    cookieSession.id = "dev-b";
    await expect(withActiveDeviceLock("sub-lock", async () => "done-b")).resolves.toBe("done-b");
  });
});
