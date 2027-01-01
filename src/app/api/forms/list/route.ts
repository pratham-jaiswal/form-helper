import { z } from "zod";
import { getGoogleConfig } from "../../../../lib/google-config.ts";
import { createGoogleClient } from "../../../../lib/google-oauth.ts";
import { requestIdentity } from "../../../../lib/request-auth.ts";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const identity = await requestIdentity(request, false);
  if (!identity) return Response.json({ error: "Not allowed" }, { status: 403 });

  try {
    const { DeviceInUseError, loadGoogleCredentials, storeGoogleCredentials, withActiveDeviceLock } = await import("../../../../lib/session.ts");
    const credentials = await loadGoogleCredentials();
    if (!credentials) return Response.json({ error: "Google account not connected" }, { status: 401 });
    return await withActiveDeviceLock(credentials.sub, async () => {

    const config = getGoogleConfig({
      clientId: process.env.GCP_CLIENT_ID,
      clientSecret: process.env.GCP_CLIENT_SECRET,
      origin: process.env.SITE_URL,
      production: process.env.NODE_ENV === "production",
    });
    const client = createGoogleClient(config);
    client.setCredentials({
      access_token: credentials.access_token,
      refresh_token: credentials.refresh_token,
      expiry_date: credentials.expiry_date,
    });
    const access = await client.getAccessToken();
    if (!access.token) throw new Error("Google authorization expired");

    await storeGoogleCredentials({
      ...credentials,
      access_token: access.token,
      expiry_date: client.credentials.expiry_date,
    });

    const url = new URL("https://www.googleapis.com/drive/v3/files");
    url.searchParams.set("q", "mimeType='application/vnd.google-apps.form' and trashed=false");
    url.searchParams.set("orderBy", "modifiedTime desc");
    url.searchParams.set("pageSize", "50");
    url.searchParams.set("fields", "files(id,name,modifiedTime)");
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${access.token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error("Could not list forms");

    const payload = z.object({
      files: z.array(z.object({
        id: z.string(),
        name: z.string(),
        modifiedTime: z.string().optional(),
      })),
    }).parse(await response.json());

    return Response.json({ forms: payload.files }, { headers: { "Cache-Control": "no-store" } });
    });
  } catch (error) {
    if (error instanceof Error && error.name === "DeviceInUseError") {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return Response.json({ error: "Could not load forms" }, { status: 503 });
  }
}
