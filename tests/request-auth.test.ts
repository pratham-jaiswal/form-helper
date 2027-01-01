import { describe, expect, it } from "vitest";
import { requestIdentity } from "@/lib/request-auth";

describe("requestIdentity", () => {
  it("allows local development requests from localhost", async () => {
    const request = new Request("http://localhost:3000/api/agent", {
      headers: { origin: "http://localhost:3000" },
    });
    expect(await requestIdentity(request)).toBe("session-user");
  });

  it("denies local requests from a non-local host", async () => {
    const request = new Request("https://example.com/api/agent", {
      headers: { origin: "http://localhost:3000" },
    });
    expect(await requestIdentity(request)).toBeNull();
  });

  it("denies state-changing requests from a mismatched origin", async () => {
    const request = new Request("http://localhost:3000/api/agent", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect(await requestIdentity(request)).toBeNull();
  });
});
