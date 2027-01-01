import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/google/lookup/route";

describe("google lookup route", () => {
  it("rejects cross-origin lookup requests", async () => {
    const response = await POST(
      new Request("http://localhost:3000/api/google/lookup", {
        method: "POST",
        headers: { origin: "https://example.com", "content-type": "application/json" },
        body: JSON.stringify({ kind: "contacts", query: "test" }),
      }),
    );
    expect(response.status).toBe(403);
  });

  it("rejects unbounded or unrecognized lookup requests", async () => {
    for (const body of [{ kind: "contacts", query: "x".repeat(101) }, { kind: "groups", account: "other@example.com" }, { kind: "other" }]) {
      const response = await POST(
        new Request("http://localhost:3000/api/google/lookup", {
          method: "POST",
          headers: { origin: "http://localhost:3000", "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      expect(response.status).toBe(400);
    }
  });
});
