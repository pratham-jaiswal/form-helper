import { getRedis, redisKey } from "./redis.ts";

export type RateLimitRedis = {
  incr: (key: string) => Promise<number>;
  expire: (key: string, seconds: number) => Promise<number>;
};

const localCounts = new Map<string, { count: number; reset: number }>();

export async function withinRateLimit(
  route: string,
  identity: string,
  limit = 30,
  windowSeconds = 60,
  redisClient: RateLimitRedis | null = getRedis(),
): Promise<boolean> {
  if (redisClient) {
    const key = redisKey("rl", route, identity);
    const count = await redisClient.incr(key);
    if (count === 1) await redisClient.expire(key, windowSeconds);
    return count <= limit;
  }

  const now = Date.now();
  for (const [key, value] of localCounts) {
    if (value.reset <= now) localCounts.delete(key);
  }
  const bucketKey = `${route}:${identity}`;
  const current = localCounts.get(bucketKey);
  if (current && current.count >= limit) return false;
  if (!current && localCounts.size >= 2000) return false;
  localCounts.set(
    bucketKey,
    current ? { ...current, count: current.count + 1 } : { count: 1, reset: now + windowSeconds * 1000 },
  );
  return true;
}
