import { randomBytes } from "node:crypto";
import { getGoogleConfig } from "../../../../../lib/google-config.ts";
import { createGoogleClient, getAuthorizationUrl } from "../../../../../lib/google-oauth.ts";
import { requestIdentity } from "../../../../../lib/request-auth.ts";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requestIdentity(request);
  if (!owner) return Response.json({ error: "Not allowed" }, { status: 403 });
  const access = new URL(request.url).searchParams.get("access");
  if (access !== null && access !== "contacts" && access !== "groups") return Response.json({ error: "Invalid request" }, { status: 400 });
  try {
    const config = getGoogleConfig({ clientId: process.env.GCP_CLIENT_ID, clientSecret: process.env.GCP_CLIENT_SECRET, origin: process.env.SITE_URL, production: process.env.NODE_ENV === "production" });
    const { getSession } = await import("../../../../../lib/session.ts");
    const session = await getSession();
    const { codeVerifier, codeChallenge } = await createGoogleClient(config).generateCodeVerifierAsync();
    if (!codeChallenge) throw new Error("PKCE unavailable");
    const state = randomBytes(32).toString("base64url");
    session.pending = { state, owner, verifier: codeVerifier, expires: Date.now() + 600000 };
    await session.save();
    return Response.json({ url: getAuthorizationUrl(config, state, codeChallenge, access ?? undefined) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Google sign-in is not set up yet." }, { status: 503 });
  }
}