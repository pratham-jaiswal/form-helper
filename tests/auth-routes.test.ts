import { beforeEach, describe, expect, it, vi } from "vitest";

const mockSessionObj: Record<string, unknown> = {
  save: vi.fn(async () => {}),
};
const mockLoadGoogleCredentials = vi.fn();
const mockStoreGoogleCredentials = vi.fn();
const mockClearGoogleSession = vi.fn();
const mockRevokeToken = vi.fn(async () => {});
const mockGetToken = vi.fn();
const mockGetTokenInfo = vi.fn();
const mockVerifyIdToken = vi.fn();

vi.mock("@/lib/session", () => ({
  getSession: vi.fn(async () => mockSessionObj),
  loadGoogleCredentials: mockLoadGoogleCredentials,
  storeGoogleCredentials: mockStoreGoogleCredentials,
  clearGoogleSession: mockClearGoogleSession,
}));

vi.mock("@/lib/google-oauth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/google-oauth")>();
  return {
    ...actual,
    createGoogleClient: () => ({
      generateCodeVerifierAsync: vi.fn(async () => ({ codeVerifier: "ver", codeChallenge: "chal" })),
      revokeToken: mockRevokeToken,
      getToken: mockGetToken,
      getTokenInfo: mockGetTokenInfo,
      verifyIdToken: mockVerifyIdToken,
    }),
  };
});

const { POST: startPost } = await import("@/app/api/auth/google/start/route");
const { GET: callbackGet } = await import("@/app/api/auth/google/callback/route");
const { POST: disconnectPost } = await import("@/app/api/auth/google/disconnect/route");
const { GET: sessionGet } = await import("@/app/api/auth/google/session/route");

describe("auth routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GCP_CLIENT_ID = "cid";
    process.env.GCP_CLIENT_SECRET = "csec";
    delete mockSessionObj.pending;
  });

  it("rejects cross-origin, non-local, and invalid parameter requests", async () => {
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

    expect((await callbackGet(new Request("https://example.com/api/auth/google/callback"))).status).toBe(403);
    expect(
      (await disconnectPost(new Request("http://localhost:3000/api/auth/google/disconnect", {
        method: "POST",
        headers: { origin: "https://evil.example" },
      }))).status,
    ).toBe(403);
    expect((await sessionGet(new Request("https://example.com/api/auth/google/session"))).status).toBe(403);
  });

  it("starts OAuth, handles session status, and disconnects cleanly", async () => {
    const startRes = await startPost(
      new Request("http://localhost:3000/api/auth/google/start", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      }),
    );
    expect(startRes.status).toBe(200);
    const startData = await startRes.json();
    expect(startData.url).toContain("https://accounts.google.com/");

    mockLoadGoogleCredentials.mockResolvedValueOnce({
      sub: "u1",
      email: "user@example.com",
      access_token: "tok",
      scopes: ["https://www.googleapis.com/auth/contacts.readonly"],
    });
    const sessRes = await sessionGet(new Request("http://localhost:3000/api/auth/google/session"));
    expect(sessRes.status).toBe(200);
    expect(await sessRes.json()).toEqual({
      connected: true,
      email: "user@example.com",
      lookupAccess: { contacts: true, groups: false },
    });

    mockLoadGoogleCredentials.mockResolvedValueOnce({
      sub: "u1",
      email: "user@example.com",
      access_token: "tok",
      refresh_token: "ref-1",
    });
    const discRes = await disconnectPost(
      new Request("http://localhost:3000/api/auth/google/disconnect", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      }),
    );
    expect(discRes.status).toBe(200);
    expect(await discRes.json()).toEqual({ disconnected: true, revoked: true });
    expect(mockRevokeToken).toHaveBeenCalledWith("ref-1");
    expect(mockClearGoogleSession).toHaveBeenCalledOnce();
  });

  it("completes OAuth callback on valid state and stores credentials", async () => {
    mockSessionObj.pending = {
      state: "st-1",
      owner: "session-user",
      verifier: "ver-1",
      expires: Date.now() + 60_000,
    };
    mockGetToken.mockResolvedValueOnce({
      tokens: { access_token: "acc", refresh_token: "ref", id_token: "idt", expiry_date: 999999 },
    });
    mockGetTokenInfo.mockResolvedValueOnce({
      aud: "cid",
      scopes: ["https://www.googleapis.com/auth/drive.file"],
    });
    mockVerifyIdToken.mockResolvedValueOnce({
      getPayload: () => ({ sub: "sub-1", email: "user@example.com", email_verified: true }),
    });

    const res = await callbackGet(
      new Request("http://localhost:3000/api/auth/google/callback?state=st-1&code=code-1"),
    );
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/?connection=success");
    expect(mockStoreGoogleCredentials).toHaveBeenCalledOnce();
  });
});
