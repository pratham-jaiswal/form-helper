import { describe, expect, it } from "vitest";
import { getGoogleConfig } from "@/lib/google-config";

describe("getGoogleConfig", () => {
  it("uses the documented local callback for the user's Google client", () => {
    const config = getGoogleConfig({ clientId: "id", clientSecret: "secret", production: false });
    expect(config.redirectUri).toBe("http://localhost:3000/api/auth/google/callback");
  });

  it("rejects missing credentials and insecure production origins", () => {
    expect(() => getGoogleConfig({ clientId: "", clientSecret: "", production: false })).toThrow();
    expect(() => getGoogleConfig({ clientId: "id", clientSecret: "secret", origin: "http://example.com", production: true })).toThrow();
  });
});
