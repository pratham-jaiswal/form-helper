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

const { storeGoogleCredentials, loadGoogleCredentials, clearGoogleSession } = await import("@/lib/session");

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
});
