import { describe, expect, it } from "vitest";
import { POST as startPost } from "@/app/api/auth/google/start/route";
import { GET as callbackGet } from "@/app/api/auth/google/callback/route";
import { POST as disconnectPost } from "@/app/api/auth/google/disconnect/route";
import { GET as sessionGet } from "@/app/api/auth/google/session/route";

describe("auth routes", () => {
  it("auth start rejects cross-origin and invalid access parameters", async () => {
    const cross = new Request("http://localhost:3000/api/auth/google/start", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect((await startPost(cross)).status).toBe(403);

    const badParam = new Request("http://localhost:3000/api/auth/google/start?access=invalid", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });
    expect((await startPost(badParam)).status).toBe(400);
  });

  it("auth callback, disconnect, and session reject non-local or cross-origin requests", async () => {
    const badCallback = new Request("https://example.com/api/auth/google/callback");
    expect((await callbackGet(badCallback)).status).toBe(403);

    const badDisconnect = new Request("http://localhost:3000/api/auth/google/disconnect", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect((await disconnectPost(badDisconnect)).status).toBe(403);

    const badSession = new Request("https://example.com/api/auth/google/session");
    expect((await sessionGet(badSession)).status).toBe(403);
  });
});
