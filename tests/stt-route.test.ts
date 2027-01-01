import { beforeEach, describe, expect, it, vi } from "vitest";

const mockLoadGoogleCredentials = vi.fn();
const mockWithinRateLimit = vi.fn();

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

const { POST } = await import("@/app/api/stt/route");

describe("STT route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OPENROUTER_API_KEY = "test-key";
  });

  it("rejects cross-origin and non-local STT requests", async () => {
    const cross = new Request("http://localhost:3000/api/stt", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect((await POST(cross)).status).toBe(403);

    const nonLocal = new Request("https://example.com/api/stt", {
      method: "POST",
      headers: { origin: "https://example.com" },
    });
    expect((await POST(nonLocal)).status).toBe(403);
  });

  it("returns 401 when unauthenticated and 429 when rate limited", async () => {
    mockLoadGoogleCredentials.mockResolvedValueOnce(null);
    const unauth = await POST(
      new Request("http://localhost:3000/api/stt", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      }),
    );
    expect(unauth.status).toBe(401);

    mockLoadGoogleCredentials.mockResolvedValueOnce({ sub: "user-1", email: "a@example.com", access_token: "tok" });
    mockWithinRateLimit.mockResolvedValueOnce(false);
    const limited = await POST(
      new Request("http://localhost:3000/api/stt", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      }),
    );
    expect(limited.status).toBe(429);
  });

  it("returns 400 on missing audio and 200 with transcribed text", async () => {
    mockLoadGoogleCredentials.mockResolvedValue({ sub: "user-1", email: "a@example.com", access_token: "tok" });
    mockWithinRateLimit.mockResolvedValue(true);

    const emptyForm = new FormData();
    const badRes = await POST(
      new Request("http://localhost:3000/api/stt", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
        body: emptyForm,
      }),
    );
    expect(badRes.status).toBe(400);

    const validForm = new FormData();
    validForm.append("audio", new Blob(["fake-audio"], { type: "audio/webm" }), "speech.webm");
    validForm.append("language", "en");

    const prevFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () =>
      Response.json({ choices: [{ message: { content: "Make a feedback form" } }] }),
    ) as unknown as typeof fetch;

    try {
      const okRes = await POST(
        new Request("http://localhost:3000/api/stt", {
          method: "POST",
          headers: { origin: "http://localhost:3000" },
          body: validForm,
        }),
      );
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ text: "Make a feedback form" });
    } finally {
      globalThis.fetch = prevFetch;
    }
  });
});
