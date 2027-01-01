import { afterEach, describe, expect, it, vi } from "vitest";

const mockConstructor = vi.fn();

vi.mock("ioredis", () => ({
  default: class MockRedis {
    url: string;
    constructor(url: string) {
      this.url = url;
      mockConstructor(url);
    }
  },
}));

describe("getRedis", () => {
  const prevUrl = process.env.REDIS_URL;
  const prevPrefix = process.env.REDIS_KEY_PREFIX;
  const prevEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (prevUrl === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = prevUrl;
    if (prevPrefix === undefined) delete process.env.REDIS_KEY_PREFIX;
    else process.env.REDIS_KEY_PREFIX = prevPrefix;
    vi.stubEnv("NODE_ENV", prevEnv ?? "test");
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns null in development when REDIS_URL is unset", async () => {
    delete process.env.REDIS_URL;
    vi.stubEnv("NODE_ENV", "development");
    const { getRedis } = await import("@/lib/redis");
    expect(getRedis()).toBeNull();
  });

  it("throws in production when REDIS_URL is unset", async () => {
    delete process.env.REDIS_URL;
    vi.stubEnv("NODE_ENV", "production");
    const { getRedis } = await import("@/lib/redis");
    expect(() => getRedis()).toThrow("REDIS_URL is required in production");
  });

  it("creates and reuses a singleton Redis client when REDIS_URL is set", async () => {
    process.env.REDIS_URL = "rediss://default:pass@example.upstash.io:6379";
    const { getRedis } = await import("@/lib/redis");
    const first = getRedis();
    const second = getRedis();
    expect(first).not.toBeNull();
    expect(first).toBe(second);
    expect(mockConstructor).toHaveBeenCalledOnce();
  });

  it("namespaces keys for local/dev vs production and supports REDIS_KEY_PREFIX", async () => {
    delete process.env.REDIS_KEY_PREFIX;
    vi.stubEnv("NODE_ENV", "development");
    const { redisKey } = await import("@/lib/redis");
    expect(redisKey("session", "123")).toBe("formhelper:local:session:123");

    vi.stubEnv("NODE_ENV", "production");
    expect(redisKey("rl", "agent", "u1")).toBe("formhelper:rl:agent:u1");

    process.env.REDIS_KEY_PREFIX = "custom:prefix:";
    expect(redisKey("op", "abc")).toBe("custom:prefix:op:abc");
  });
});
