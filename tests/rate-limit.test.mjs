import assert from "node:assert/strict";
import test from "node:test";
import { withinRateLimit } from "../src/lib/rate-limit.ts";

test("enforces the per-user per-minute limit in local fallback mode", async () => {
  const prevRedis = process.env.REDIS_URL;
  delete process.env.REDIS_URL;
  try {
    const user = `test-user-${Date.now()}`;
    for (let i = 0; i < 30; i++) {
      assert.equal(await withinRateLimit("agent", user, 30, 60), true);
    }
    assert.equal(await withinRateLimit("agent", user, 30, 60), false);
    assert.equal(await withinRateLimit("stt", user, 30, 60), true);
  } finally {
    if (prevRedis !== undefined) process.env.REDIS_URL = prevRedis;
  }
});

test("uses atomic INCR and EXPIRE on first window hit when Redis is present", async () => {
  const counts = new Map();
  const expiries = new Map();
  const mockRedis = {
    async incr(key) {
      const next = (counts.get(key) ?? 0) + 1;
      counts.set(key, next);
      return next;
    },
    async expire(key, seconds) {
      expiries.set(key, seconds);
      return 1;
    },
  };

  assert.equal(await withinRateLimit("tts", "sub-1", 2, 60, mockRedis), true);
  assert.equal(expiries.get("formhelper:rl:tts:sub-1"), 60);
  assert.equal(await withinRateLimit("tts", "sub-1", 2, 60, mockRedis), true);
  assert.equal(await withinRateLimit("tts", "sub-1", 2, 60, mockRedis), false);
});
