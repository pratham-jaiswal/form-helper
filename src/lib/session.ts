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

function sessionPassword() {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) throw new Error("Session not configured");
  return password;
}

function sessionKey(id: string) {
  return redisKey("session", id);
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

  if (redis) {
    session.id ??= randomUUID();
    delete session.credentials;
    const sealed = await sealData(validated, { password: sessionPassword(), ttl: SESSION_TTL_SECONDS });
    await redis.set(sessionKey(session.id), sealed, "EX", SESSION_TTL_SECONDS);
    await session.save();
    return;
  }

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
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }

  if (!session.credentials) return null;
  const parsed = credentialsSchema.safeParse(session.credentials);
  return parsed.success ? parsed.data : null;
}

export async function clearGoogleSession() {
  const session = await getSession();
  const redis = getRedis();
  if (redis && session.id) {
    await redis.del(sessionKey(session.id));
  }
  session.destroy();
}
