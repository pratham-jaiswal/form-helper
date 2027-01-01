import { describe, expect, it } from "vitest";
import { readJsonBody } from "@/lib/request-body";

describe("readJsonBody", () => {
  it("parses valid JSON within byte limit", async () => {
    const req = new Request("http://localhost:3000/api/test", {
      method: "POST",
      body: JSON.stringify({ hello: "world" }),
    });
    expect(await readJsonBody(req)).toEqual({ hello: "world" });
  });

  it("rejects invalid JSON and oversized bodies", async () => {
    const bad = new Request("http://localhost:3000/api/test", { method: "POST", body: "{bad" });
    await expect(readJsonBody(bad)).rejects.toThrow();

    const big = new Request("http://localhost:3000/api/test", {
      method: "POST",
      body: JSON.stringify({ text: "x".repeat(500) }),
    });
    await expect(readJsonBody(big, 100)).rejects.toThrow();
  });
});
