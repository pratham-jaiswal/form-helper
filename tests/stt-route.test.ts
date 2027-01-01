import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/stt/route";

describe("STT route", () => {
  it("rejects cross-origin STT requests", async () => {
    const request = new Request("http://localhost:3000/api/stt", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect((await POST(request)).status).toBe(403);
  });

  it("rejects STT requests from non-local hosts in development", async () => {
    const request = new Request("https://example.com/api/stt", {
      method: "POST",
      headers: { origin: "https://example.com" },
    });
    expect((await POST(request)).status).toBe(403);
  });
});
