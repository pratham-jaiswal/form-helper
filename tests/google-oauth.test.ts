import { describe, expect, it } from "vitest";
import { getAuthorizationUrl, validOAuthState } from "@/lib/google-oauth";

describe("google-oauth", () => {
  it("requests form, contact, and group scopes together on initial sign-in", () => {
    const url = new URL(
      getAuthorizationUrl(
        { clientId: "client", clientSecret: "secret", origin: "http://localhost:3000", redirectUri: "http://localhost:3000/api/auth/google/callback" },
        "random-state",
        "test-challenge",
      ),
    );
    expect(url.searchParams.get("state")).toBe("random-state");
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3000/api/auth/google/callback");
    expect(url.searchParams.get("code_challenge")).toBe("test-challenge");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("scope")).toContain("https://www.googleapis.com/auth/drive.file");
    expect(url.searchParams.get("scope")).toContain("https://www.googleapis.com/auth/contacts.readonly");
    expect(url.searchParams.get("scope")).toContain("https://www.googleapis.com/auth/admin.directory.group.readonly");
    expect(url.searchParams.get("access_type")).toBe("offline");
  });

  it("requests only the selected optional lookup permission", () => {
    const config = { clientId: "client", clientSecret: "secret", origin: "http://localhost:3000", redirectUri: "http://localhost:3000/api/auth/google/callback" };
    const contacts = new URL(getAuthorizationUrl(config, "state", "challenge", "contacts"));
    const groups = new URL(getAuthorizationUrl(config, "state", "challenge", "groups"));
    expect(contacts.searchParams.get("scope")).toContain("https://www.googleapis.com/auth/contacts.readonly");
    expect(contacts.searchParams.get("scope")).not.toContain("https://www.googleapis.com/auth/admin.directory.group.readonly");
    expect(groups.searchParams.get("scope")).toContain("https://www.googleapis.com/auth/admin.directory.group.readonly");
    expect(groups.searchParams.get("scope")).not.toContain("https://www.googleapis.com/auth/contacts.readonly");
    expect(contacts.searchParams.get("include_granted_scopes")).toBe("true");
  });

  it("accepts OAuth callbacks only for the initiating user and unexpired state", () => {
    const pending = { state: "correct", owner: "user-a", verifier: "verifier", expires: Date.now() + 1000 };
    expect(validOAuthState(pending, "correct", "user-a")).toBe(true);
    expect(validOAuthState(pending, "wrong", "user-a")).toBe(false);
    expect(validOAuthState(pending, "correct", "user-b")).toBe(false);
    expect(validOAuthState({ ...pending, expires: 0 }, "correct", "user-a")).toBe(false);
  });
});
