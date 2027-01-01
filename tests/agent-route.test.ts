import { beforeEach, describe, expect, it, vi } from "vitest";

const mockLoadGoogleCredentials = vi.fn();
const mockWithinRateLimit = vi.fn();
const mockCallAgent = vi.fn();

vi.mock("@/lib/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/session")>();
  return {
    ...actual,
    loadGoogleCredentials: mockLoadGoogleCredentials,
    withActiveDeviceLock: async (_sub: string, fn: () => Promise<unknown>) => fn(),
  };
});

vi.mock("@/lib/rate-limit", () => ({
  withinRateLimit: mockWithinRateLimit,
}));

vi.mock("@/lib/openrouter", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/openrouter")>();
  return {
    ...actual,
    callAgent: mockCallAgent,
  };
});

const { POST } = await import("@/app/api/agent/route");

describe("agent route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OPENROUTER_API_KEY = "test-key";
  });

  it("rejects requests from a different origin", async () => {
    const request = new Request("http://localhost:3000/api/agent", {
      method: "POST",
      headers: { origin: "https://example.com", "content-type": "application/json" },
      body: JSON.stringify({ message: "Hello", language: "en" }),
    });
    expect((await POST(request)).status).toBe(403);
  });

  it("rejects invalid requests without calling the model", async () => {
    const request = new Request("http://localhost:3000/api/agent", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ message: "", language: "en" }),
    });
    expect((await POST(request)).status).toBe(400);
  });

  it("returns 401 when Google session is missing", async () => {
    mockLoadGoogleCredentials.mockResolvedValue(null);
    const request = new Request("http://localhost:3000/api/agent", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ message: "Make a feedback form", language: "en" }),
    });
    expect((await POST(request)).status).toBe(401);
  });

  it("returns 429 when rate limited and 200 when authenticated", async () => {
    mockLoadGoogleCredentials.mockResolvedValue({ sub: "user-1", email: "a@example.com", access_token: "tok" });
    mockWithinRateLimit.mockResolvedValueOnce(false);
    const req1 = new Request("http://localhost:3000/api/agent", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ message: "Make a form", language: "en" }),
    });
    expect((await POST(req1)).status).toBe(429);

    mockWithinRateLimit.mockResolvedValueOnce(true);
    mockCallAgent.mockResolvedValueOnce({ status: "needs_info", reply_to_user: "Sure!", form_spec: null });
    const req2 = new Request("http://localhost:3000/api/agent", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ message: "Make a form", language: "en" }),
    });
    const res2 = await POST(req2);
    expect(res2.status).toBe(200);
    expect(await res2.json()).toEqual({ status: "needs_info", reply_to_user: "Sure!", form_spec: null });
  });
});
