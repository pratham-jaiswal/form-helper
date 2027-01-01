import { randomUUID } from "node:crypto";
import { getIronSession, sealData, unsealData } from "iron-session";
import { cookies } from "next/headers";
import { z } from "zod";
import type { PendingOAuth } from "./google-oauth.ts";
import { getRedis, redisKey } from "./redis.ts";

const credentialsSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1).optional(),
  expiry_date: z.number().nullable().optional(),
  sub: z.string().min(1),
  email: z.string().email(),
  scopes: z.array(z.string()).optional(),
});

export type GoogleCredentials = z.infer<typeof credentialsSchema>;

type SessionData = {
  id?: string;
  pending?: PendingOAuth;
  credentials?: GoogleCredentials;
};

const SESSION_TTL_SECONDS = 7 * 86400;
const MAX_DEVICES_PER_ACCOUNT = 2;
const ACTIVE_DEVICE_TTL_SECONDS = 35;

const memoryUserSessions = new Map<string, string[]>();
const memoryActiveDevice = new Map<string, { sessionId: string; expiresAt: number }>();

export class DeviceInUseError extends Error {
  constructor() {
    super("Your account is currently in use on another device. Please use one device at a time.");
    this.name = "DeviceInUseError";
  }
}

function sessionPassword() {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) throw new Error("Session not configured");
  return password;
}

function sessionKey(id: string) {
  return redisKey("session", id);
}

function userSessionsKey(sub: string) {
  return redisKey("user_sessions", sub);
}

function activeDeviceKey(sub: string) {
  return redisKey("active_device", sub);
}

function parseSessionList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string" && item.length > 0) : [];
  } catch {
    return [];
  }
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    cookieName: "formhelper_session",
    password: sessionPassword(),
    ttl: SESSION_TTL_SECONDS,
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" },
  });
}

export async function storeGoogleCredentials(credentials: GoogleCredentials) {
  const validated = credentialsSchema.parse(credentials);
  const session = await getSession();
  const redis = getRedis();
  session.id ??= randomUUID();
  const sessionId = session.id;

  if (redis) {
    delete session.credentials;
    const sealed = await sealData(validated, { password: sessionPassword(), ttl: SESSION_TTL_SECONDS });
    await redis.set(sessionKey(sessionId), sealed, "EX", SESSION_TTL_SECONDS);

    const list = parseSessionList(await redis.get(userSessionsKey(validated.sub))).filter((id) => id !== sessionId);
    list.push(sessionId);
    while (list.length > MAX_DEVICES_PER_ACCOUNT) {
      const oldest = list.shift();
      if (oldest) {
        await redis.del(sessionKey(oldest));
        const active = await redis.get(activeDeviceKey(validated.sub));
        if (active === oldest) await redis.del(activeDeviceKey(validated.sub));
      }
    }
    await redis.set(userSessionsKey(validated.sub), JSON.stringify(list), "EX", SESSION_TTL_SECONDS);
    await session.save();
    return;
  }

  const list = (memoryUserSessions.get(validated.sub) ?? []).filter((id) => id !== sessionId);
  list.push(sessionId);
  while (list.length > MAX_DEVICES_PER_ACCOUNT) {
    const oldest = list.shift();
    if (oldest) {
      const active = memoryActiveDevice.get(validated.sub);
      if (active?.sessionId === oldest) memoryActiveDevice.delete(validated.sub);
    }
  }
  memoryUserSessions.set(validated.sub, list);
  session.credentials = validated;
  await session.save();
}

export async function loadGoogleCredentials(): Promise<GoogleCredentials | null> {
  const session = await getSession();
  const redis = getRedis();

  if (redis) {
    if (!session.id) return null;
    const sealed = await redis.get(sessionKey(session.id));
    if (!sealed) return null;
    try {
      const data = await unsealData<unknown>(sealed, { password: sessionPassword(), ttl: SESSION_TTL_SECONDS });
      const parsed = credentialsSchema.safeParse(data);
      if (!parsed.success) return null;
      const rawList = await redis.get(userSessionsKey(parsed.data.sub));
      if (rawList !== null) {
        const list = parseSessionList(rawList);
        if (!list.includes(session.id)) {
          await redis.del(sessionKey(session.id));
          return null;
        }
      }
      return parsed.data;
    } catch {
      return null;
    }
  }

  if (!session.credentials) return null;
  const parsed = credentialsSchema.safeParse(session.credentials);
  if (!parsed.success) return null;
  const list = memoryUserSessions.get(parsed.data.sub);
  if (list && (!session.id || !list.includes(session.id))) {
    return null;
  }
  return parsed.data;
}

export async function clearGoogleSession() {
  const session = await getSession();
  const redis = getRedis();
  const sessionId = session.id;
  let sub: string | null = null;

  if (redis && sessionId) {
    const sealed = await redis.get(sessionKey(sessionId));
    if (sealed) {
      try {
        const data = await unsealData<unknown>(sealed, { password: sessionPassword(), ttl: SESSION_TTL_SECONDS });
        const parsed = credentialsSchema.safeParse(data);
        if (parsed.success) sub = parsed.data.sub;
      } catch {}
    }
    await redis.del(sessionKey(sessionId));
    if (sub) {
      const list = parseSessionList(await redis.get(userSessionsKey(sub))).filter((id) => id !== sessionId);
      if (list.length) {
        await redis.set(userSessionsKey(sub), JSON.stringify(list), "EX", SESSION_TTL_SECONDS);
      } else {
        await redis.del(userSessionsKey(sub));
      }
      const active = await redis.get(activeDeviceKey(sub));
      if (active === sessionId) await redis.del(activeDeviceKey(sub));
    }
  } else if (sessionId) {
    const parsed = session.credentials ? credentialsSchema.safeParse(session.credentials) : null;
    if (parsed?.success) sub = parsed.data.sub;
    if (sub) {
      const list = (memoryUserSessions.get(sub) ?? []).filter((id) => id !== sessionId);
      if (list.length) memoryUserSessions.set(sub, list);
      else memoryUserSessions.delete(sub);
      const active = memoryActiveDevice.get(sub);
      if (active?.sessionId === sessionId) memoryActiveDevice.delete(sub);
    }
  }
  session.destroy();
}

export async function withActiveDeviceLock<T>(sub: string, fn: () => Promise<T>): Promise<T> {
  const session = await getSession();
  const sessionId = session.id;
  if (!sessionId) throw new DeviceInUseError();
  const redis = getRedis();

  if (redis) {
    const key = activeDeviceKey(sub);
    const current = await redis.get(key);
    if (current && current !== sessionId) {
      throw new DeviceInUseError();
    }
    await redis.set(key, sessionId, "EX", ACTIVE_DEVICE_TTL_SECONDS);
    try {
      return await fn();
    } finally {
      const after = await redis.get(key);
      if (after === sessionId) await redis.del(key);
    }
  }

  const now = Date.now();
  const current = memoryActiveDevice.get(sub);
  if (current && current.expiresAt > now && current.sessionId !== sessionId) {
    throw new DeviceInUseError();
  }
  memoryActiveDevice.set(sub, { sessionId, expiresAt: now + ACTIVE_DEVICE_TTL_SECONDS * 1000 });
  try {
    return await fn();
  } finally {
    const after = memoryActiveDevice.get(sub);
    if (after?.sessionId === sessionId) memoryActiveDevice.delete(sub);
  }
}
