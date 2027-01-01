import { getGoogleConfig } from "../../../../../lib/google-config.ts";
import { createGoogleClient, googleScopes, validOAuthState } from "../../../../../lib/google-oauth.ts";
import { requestIdentity } from "../../../../../lib/request-auth.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requestIdentity(request, false);
  if (!owner) return new Response("Not allowed", { status: 403 });
  const callback = new URL(request.url);
  const origin = process.env.SITE_URL ?? "http://localhost:3000";
  try {
    const { getSession, loadGoogleCredentials, storeGoogleCredentials } = await import("../../../../../lib/session.ts");
    const session = await getSession();
    const pending = session.pending;
    if (!validOAuthState(pending, callback.searchParams.get("state"), owner)) return new Response("Invalid sign-in request", { status: 403 });
    delete session.pending;
    await session.save();
    const code = callback.searchParams.get("code");
    if (!code || !pending) return Response.redirect(`${origin}/?connection=cancelled`, 303);
    const config = getGoogleConfig({ clientId: process.env.GCP_CLIENT_ID, clientSecret: process.env.GCP_CLIENT_SECRET, origin: process.env.SITE_URL, production: process.env.NODE_ENV === "production" });
    const client = createGoogleClient(config);
    const { tokens } = await client.getToken({ code, codeVerifier: pending.verifier, redirect_uri: config.redirectUri });
    if (!tokens.access_token || !tokens.id_token) throw new Error("Missing Google credentials");
    const info = await client.getTokenInfo(tokens.access_token);
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: config.clientId });
    const profile = ticket.getPayload();
    if (info.aud !== config.clientId || !info.scopes.includes(googleScopes[2]) || !profile?.sub || !profile.email || !profile.email_verified) throw new Error("Google permission missing");
    const existing = await loadGoogleCredentials();
    const refreshToken = tokens.refresh_token ?? existing?.refresh_token;
    await storeGoogleCredentials({
      access_token: tokens.access_token,
      ...(refreshToken ? { refresh_token: refreshToken } : {}),
      expiry_date: tokens.expiry_date,
      sub: profile.sub,
      email: profile.email,
      scopes: info.scopes,
    });
    return Response.redirect(`${config.origin}/?connection=success`, 303);
  } catch {
    return Response.redirect(`${origin}/?connection=failed`, 303);
  }
}