import { requestIdentity } from "../../../../../lib/request-auth.ts";
import { lookupScopes } from "../../../../../lib/google-oauth.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const owner = await requestIdentity(request, false);
  if (!owner) return Response.json({ error: "Not allowed" }, { status: 403 });
  try {
    const { loadGoogleCredentials } = await import("../../../../../lib/session.ts");
    const credentials = await loadGoogleCredentials();
    return Response.json({ connected: Boolean(credentials), email: credentials?.email ?? null, lookupAccess: { contacts: credentials?.scopes?.includes(lookupScopes.contacts) ?? false, groups: credentials?.scopes?.includes(lookupScopes.groups) ?? false } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ connected: false, email: null }, { headers: { "Cache-Control": "no-store" } });
  }
}