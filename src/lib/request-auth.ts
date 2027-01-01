import { isSameOrigin } from "./agent-request.ts";

function isLocalLoopbackOrigin(origin: string | null, port: string): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") &&
      parsed.port === port
    );
  } catch {
    return false;
  }
}

export async function requestIdentity(request: Request, requireOrigin = true): Promise<string | null> {
  const production = process.env.NODE_ENV === "production";
  const expectedOrigin = process.env.SITE_URL;
  if (!production) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    let matchesSiteUrl = false;
    if (expectedOrigin) {
      try {
        const site = new URL(expectedOrigin);
        matchesSiteUrl =
          url.origin === site.origin ||
          request.headers.get("host") === site.host ||
          request.headers.get("x-forwarded-host") === site.host;
      } catch {}
    }
    if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1" && !matchesSiteUrl) return null;
    const allowedSiteOrigin = Boolean(expectedOrigin && isSameOrigin(origin, expectedOrigin));
    if (requireOrigin && !isSameOrigin(origin, url.origin) && !isLocalLoopbackOrigin(origin, url.port) && !allowedSiteOrigin) {
      return null;
    }
    return "session-user";
  }
  if (!expectedOrigin) return null;
  if (requireOrigin && !isSameOrigin(request.headers.get("origin"), expectedOrigin)) return null;
  return "session-user";
}