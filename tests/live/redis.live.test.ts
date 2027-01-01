import Redis from "ioredis";
import { afterAll, describe, expect, it } from "vitest";
import { withinRateLimit } from "@/lib/rate-limit";
import { redisKey } from "@/lib/redis";

try {
  process.loadEnvFile(".env");
} catch {}

const redisUrl = process.env.REDIS_URL?.trim();
const testKey = redisKey("live-test", String(Date.now()));
const rlUser = `live-user-${Date.now()}`;
let client: Redis | null = null;

describe("live Redis integration", () => {
  afterAll(async () => {
    if (client) {
      await client.del(testKey, redisKey("rl", "live", rlUser));
      await client.quit();
      client = null;
    }
  });

  it.skipIf(!redisUrl)("connects, stores/reads values with TTL, and enforces rate limit", async () => {
    client = new Redis(redisUrl!, { maxRetriesPerRequest: 2 });
    await client.set(testKey, "ok", "EX", 30);
    expect(await client.get(testKey)).toBe("ok");

    expect(await withinRateLimit("live", rlUser, 2, 30, client)).toBe(true);
    expect(await withinRateLimit("live", rlUser, 2, 30, client)).toBe(true);
    expect(await withinRateLimit("live", rlUser, 2, 30, client)).toBe(false);
  }, 15000);
});
