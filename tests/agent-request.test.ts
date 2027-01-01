import { describe, expect, it } from "vitest";
import { agentRequestSchema, isSameOrigin } from "@/lib/agent-request";

describe("agentRequestSchema & isSameOrigin", () => {
  it("accepts a bounded conversation request", () => {
    expect(agentRequestSchema.safeParse({ message: "Create a form", language: "en", history: [] }).success).toBe(true);
  });

  it("rejects unexpected fields and oversized histories", () => {
    const history = Array.from({ length: 25 }, () => ({ role: "user", content: "Hi" }));
    expect(agentRequestSchema.safeParse({ message: "Hello", language: "en", history }).success).toBe(false);
    expect(agentRequestSchema.safeParse({ message: "Hello", language: "en", apiKey: "not allowed" }).success).toBe(false);
  });

  it("requires an exact origin for state-changing requests", () => {
    expect(isSameOrigin("http://localhost:3000", "http://localhost:3000")).toBe(true);
    expect(isSameOrigin("http://localhost:3000.evil.test", "http://localhost:3000")).toBe(false);
    expect(isSameOrigin(null, "http://localhost:3000")).toBe(false);
  });
});
