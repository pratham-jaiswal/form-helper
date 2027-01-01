import { isSameOrigin } from "./agent-request.ts";

export async function requestIdentity(request: Request, requireOrigin = true): Promise<string | null> {
  const production = process.env.NODE_ENV === "production";
  if (!production) {
    const url = new URL(request.url);
    if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return null;
    if (requireOrigin && !isSameOrigin(request.headers.get("origin"), url.origin)) return null;
    return "session-user";
  }
  const expectedOrigin = process.env.SITE_URL;
  if (!expectedOrigin) return null;
  if (requireOrigin && !isSameOrigin(request.headers.get("origin"), expectedOrigin)) return null;
  return "session-user";
}