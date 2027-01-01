import { beforeEach, describe, expect, it, vi } from "vitest";

const mockLoadGoogleCredentials = vi.fn();
const mockStoreGoogleCredentials = vi.fn();
const mockLookupContacts = vi.fn();
const mockLookupGroups = vi.fn();

vi.mock("@/lib/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/session")>();
  return {
    ...actual,
    loadGoogleCredentials: mockLoadGoogleCredentials,
    storeGoogleCredentials: mockStoreGoogleCredentials,
    withActiveDeviceLock: async (_sub: string, fn: () => Promise<unknown>) => fn(),
  };
});

vi.mock("@/lib/google-oauth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/google-oauth")>();
  return {
    ...actual,
    createGoogleClient: () => ({
      setCredentials: vi.fn(),
      getAccessToken: vi.fn(async () => ({ token: "fresh-access" })),
      credentials: { expiry_date: Date.now() + 3600_000 },
    }),
  };
});

vi.mock("@/lib/google-lookup", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/google-lookup")>();
  return {
    ...actual,
    lookupContacts: mockLookupContacts,
    lookupGroups: mockLookupGroups,
  };
});

const { POST } = await import("@/app/api/google/lookup/route");

describe("google lookup route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GCP_CLIENT_ID = "cid";
    process.env.GCP_CLIENT_SECRET = "csec";
  });

  it("rejects cross-origin and invalid lookup requests", async () => {
    const cross = await POST(
      new Request("http://localhost:3000/api/google/lookup", {
        method: "POST",
        headers: { origin: "https://example.com", "content-type": "application/json" },
        body: JSON.stringify({ kind: "contacts", query: "test" }),
      }),
    );
    expect(cross.status).toBe(403);

    for (const body of [{ kind: "contacts", query: "x".repeat(101) }, { kind: "groups", account: "other@example.com" }, { kind: "other" }]) {
      const res = await POST(
        new Request("http://localhost:3000/api/google/lookup", {
          method: "POST",
          headers: { origin: "http://localhost:3000", "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      expect(res.status).toBe(400);
    }
  });

  it("returns 401 when disconnected and 403 when scope is missing", async () => {
    mockLoadGoogleCredentials.mockResolvedValueOnce(null);
    const unauth = await POST(
      new Request("http://localhost:3000/api/google/lookup", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ kind: "contacts", query: "alice" }),
      }),
    );
    expect(unauth.status).toBe(401);

    mockLoadGoogleCredentials.mockResolvedValueOnce({
      sub: "s1",
      email: "a@example.com",
      access_token: "tok",
      scopes: ["openid", "email"],
    });
    const noScope = await POST(
      new Request("http://localhost:3000/api/google/lookup", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ kind: "contacts", query: "alice" }),
      }),
    );
    expect(noScope.status).toBe(403);
  });

  it("returns contacts and groups when authorized", async () => {
    mockLoadGoogleCredentials.mockResolvedValue({
      sub: "s1",
      email: "a@example.com",
      access_token: "tok",
      scopes: [
        "https://www.googleapis.com/auth/contacts.readonly",
        "https://www.googleapis.com/auth/admin.directory.group.readonly",
      ],
    });
    mockLookupContacts.mockResolvedValueOnce([{ name: "Alice", email: "alice@example.com" }]);
    const contactsRes = await POST(
      new Request("http://localhost:3000/api/google/lookup", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ kind: "contacts", query: "alice" }),
      }),
    );
    expect(contactsRes.status).toBe(200);
    expect(await contactsRes.json()).toEqual({ contacts: [{ name: "Alice", email: "alice@example.com" }] });

    mockLookupGroups.mockResolvedValueOnce({ groups: [{ name: "Team", email: "team@example.com" }], nextPageToken: null });
    const groupsRes = await POST(
      new Request("http://localhost:3000/api/google/lookup", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ kind: "groups" }),
      }),
    );
    expect(groupsRes.status).toBe(200);
    expect(await groupsRes.json()).toEqual({ groups: [{ name: "Team", email: "team@example.com" }], nextPageToken: null });
  });
});
