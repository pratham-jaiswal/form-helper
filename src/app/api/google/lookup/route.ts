import { z } from "zod";
import { getGoogleConfig } from "../../../../lib/google-config.ts";
import { GoogleLookupError, lookupContacts, lookupGroups } from "../../../../lib/google-lookup.ts";
import { createGoogleClient, lookupScopes } from "../../../../lib/google-oauth.ts";
import { requestIdentity } from "../../../../lib/request-auth.ts";
import { readJsonBody } from "../../../../lib/request-body.ts";

export const runtime = "nodejs";

const lookupRequest = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("contacts"), query: z.string().trim().max(100) }),
  z.strictObject({ kind: z.literal("groups"), pageToken: z.string().max(2048).optional() }),
]);

export async function POST(request: Request) {
  const identity = await requestIdentity(request);
  if (!identity) return Response.json({ error: "Not allowed" }, { status: 403 });
  let input: z.infer<typeof lookupRequest>;
  try {
    input = lookupRequest.parse(await readJsonBody(request));
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    const { DeviceInUseError, loadGoogleCredentials, storeGoogleCredentials, withActiveDeviceLock } = await import("../../../../lib/session.ts");
    const credentials = await loadGoogleCredentials();
    if (!credentials) return Response.json({ code: "not_connected" }, { status: 401 });
    if (!credentials.scopes?.includes(lookupScopes[input.kind])) return Response.json({ code: "permission_required" }, { status: 403 });
    return await withActiveDeviceLock(credentials.sub, async () => {
      const config = getGoogleConfig({ clientId: process.env.GCP_CLIENT_ID, clientSecret: process.env.GCP_CLIENT_SECRET, origin: process.env.SITE_URL, production: process.env.NODE_ENV === "production" });
      const client = createGoogleClient(config);
      client.setCredentials({ access_token: credentials.access_token, refresh_token: credentials.refresh_token, expiry_date: credentials.expiry_date });
      const access = await client.getAccessToken();
      if (!access.token) throw new Error("Google authorization expired");
      await storeGoogleCredentials({ ...credentials, access_token: access.token, expiry_date: client.credentials.expiry_date });
      const data = input.kind === "contacts"
        ? { contacts: await lookupContacts(access.token, input.query) }
        : await lookupGroups(access.token, credentials.email, input.pageToken);
      return Response.json(data, { headers: { "Cache-Control": "no-store" } });
    });
  } catch (error) {
    if (error instanceof Error && error.name === "DeviceInUseError") return Response.json({ error: error.message, code: "device_in_use" }, { status: 409 });
    if (error instanceof GoogleLookupError && error.status === 401) return Response.json({ code: "not_connected" }, { status: 401 });
    return Response.json({ code: "unavailable" }, { status: 503 });
  }
}