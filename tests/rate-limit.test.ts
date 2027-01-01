import { describe, expect, it } from "vitest";
import { withinRateLimit } from "@/lib/rate-limit";

describe("withinRateLimit", () => {
  it("enforces the per-user per-minute limit in local fallback mode", async () => {
    const prevRedis = process.env.REDIS_URL;
    delete process.env.REDIS_URL;
    try {
      const user = `test-user-${Date.now()}`;
      for (let i = 0; i < 30; i++) {
        expect(await withinRateLimit("agent", user, 30, 60, null)).toBe(true);
      }
      expect(await withinRateLimit("agent", user, 30, 60, null)).toBe(false);
      expect(await withinRateLimit("stt", user, 30, 60, null)).toBe(true);
    } finally {
      if (prevRedis !== undefined) process.env.REDIS_URL = prevRedis;
    }
  });

  it("uses atomic INCR and EXPIRE on first window hit when Redis is present", async () => {
    const counts = new Map<string, number>();
    const expiries = new Map<string, number>();
    const mockRedis = {
      async incr(key: string) {
        const next = (counts.get(key) ?? 0) + 1;
        counts.set(key, next);
        return next;
      },
      async expire(key: string, seconds: number) {
        expiries.set(key, seconds);
        return 1;
      },
    };

    expect(await withinRateLimit("tts", "sub-1", 2, 60, mockRedis)).toBe(true);
    expect(expiries.get("formhelper:local:rl:tts:sub-1")).toBe(60);
    expect(await withinRateLimit("tts", "sub-1", 2, 60, mockRedis)).toBe(true);
    expect(await withinRateLimit("tts", "sub-1", 2, 60, mockRedis)).toBe(false);
  });
});
