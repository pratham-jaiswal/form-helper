import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { z } from "zod";
import type { PendingOAuth } from "./google-oauth.ts";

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
  pending?: PendingOAuth;
  credentials?: GoogleCredentials;
};

function sessionPassword() {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) throw new Error("Session not configured");
  return password;
}

const SESSION_TTL_SECONDS = 7 * 86400;

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    cookieName: "formhelper_session",
    password: sessionPassword(),
    ttl: SESSION_TTL_SECONDS,
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" },
  });
}

export async function storeGoogleCredentials(credentials: GoogleCredentials) {
  const session = await getSession();
  session.credentials = credentialsSchema.parse(credentials);
  await session.save();
}

export async function loadGoogleCredentials(): Promise<GoogleCredentials | null> {
  const session = await getSession();
  if (!session.credentials) return null;
  const parsed = credentialsSchema.safeParse(session.credentials);
  return parsed.success ? parsed.data : null;
}