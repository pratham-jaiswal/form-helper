import Redis from "ioredis";

let client: Redis | undefined;

export function getRedisKeyPrefix(): string {
  const explicit = process.env.REDIS_KEY_PREFIX?.trim().replace(/:+$/, "");
  if (explicit) return explicit;
  return process.env.NODE_ENV === "production" ? "formhelper" : "formhelper:local";
}

export function redisKey(...parts: string[]): string {
  return `${getRedisKeyPrefix()}:${parts.join(":")}`;
}

export function getRedis(): Redis | null {
  const url = process.env.REDIS_URL?.trim();
  if (!url) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("REDIS_URL is required in production");
    }
    return null;
  }
  if (!client) {
    client = new Redis(url, {
      maxRetriesPerRequest: 2,
      lazyConnect: true,
    });
  }
  return client;
}
