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

const { POST } = await import("@/app/api/tts/route");

describe("TTS route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OPENROUTER_API_KEY = "test-key";
  });

  it("rejects cross-origin TTS requests", async () => {
    const request = new Request("http://localhost:3000/api/tts", {
      method: "POST",
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      body: JSON.stringify({ text: "Hello", language: "en" }),
    });
    expect((await POST(request)).status).toBe(403);
  });

  it("rejects invalid TTS payloads", async () => {
    const request = new Request("http://localhost:3000/api/tts", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ text: "", language: "en" }),
    });
    expect((await POST(request)).status).toBe(400);
  });

  it("returns 401 when unauthenticated and audio/wav when authenticated", async () => {
    mockLoadGoogleCredentials.mockResolvedValueOnce(null);
    const unauth = await POST(
      new Request("http://localhost:3000/api/tts", {
        method: "POST",
        headers: { origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ text: "Hello", language: "en" }),
      }),
    );
    expect(unauth.status).toBe(401);

    mockLoadGoogleCredentials.mockResolvedValueOnce({ sub: "user-1", email: "a@example.com", access_token: "tok" });
    mockWithinRateLimit.mockResolvedValueOnce(true);

    const sse = `data: ${JSON.stringify({
      choices: [{ delta: { audio: { data: Buffer.from("pcmdata").toString("base64") } } }],
    })}\n\ndata: [DONE]\n\n`;

    const prevFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () =>
      new Response(sse, { headers: { "Content-Type": "text/event-stream" } }),
    ) as unknown as typeof fetch;

    try {
      const ok = await POST(
        new Request("http://localhost:3000/api/tts", {
          method: "POST",
          headers: { origin: "http://localhost:3000", "content-type": "application/json" },
          body: JSON.stringify({ text: "Hello", language: "en" }),
        }),
      );
      expect(ok.status).toBe(200);
      expect(ok.headers.get("content-type")).toBe("audio/wav");
      const buf = Buffer.from(await ok.arrayBuffer());
      expect(buf.subarray(0, 4).toString()).toBe("RIFF");
      expect(buf.subarray(44).toString()).toBe("pcmdata");
    } finally {
      globalThis.fetch = prevFetch;
    }
  });
});
