import { getGoogleConfig } from "../../../../../lib/google-config.ts";
import { createGoogleClient } from "../../../../../lib/google-oauth.ts";
import { requestIdentity } from "../../../../../lib/request-auth.ts";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requestIdentity(request);
  if (!owner) return Response.json({ error: "Not allowed" }, { status: 403 });
  try {
    const { clearGoogleSession, loadGoogleCredentials } = await import("../../../../../lib/session.ts");
    const credentials = await loadGoogleCredentials();
    if (!credentials) {
      await clearGoogleSession();
      return Response.json({ disconnected: true, revoked: true });
    }
    let revoked = false;
    try {
      if (credentials.refresh_token) {
        const config = getGoogleConfig({ clientId: process.env.GCP_CLIENT_ID, clientSecret: process.env.GCP_CLIENT_SECRET, origin: process.env.SITE_URL, production: process.env.NODE_ENV === "production" });
        await createGoogleClient(config).revokeToken(credentials.refresh_token);
      }
      revoked = true;
    } catch {
      revoked = false;
    }
    await clearGoogleSession();
    return Response.json({ disconnected: true, revoked });
  } catch {
    return Response.json({ error: "Could not disconnect. Please try again." }, { status: 500 });
  }
}