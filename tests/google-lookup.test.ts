import { describe, expect, it } from "vitest";
import { lookupContacts, lookupGroups } from "@/lib/google-lookup";

describe("google-lookup", () => {
  it("searches contacts with bounded fields and deduplicated email results", async () => {
    let url: URL | undefined;
    const fetcher: typeof fetch = async (target) => {
      url = new URL(String(target));
      return Response.json({
        results: [
          { person: { names: [{ displayName: "First Person" }], emailAddresses: [{ value: "person@example.com" }] } },
          { person: { emailAddresses: [{ value: "PERSON@example.com" }, { value: "not-an-email" }] } },
        ],
      });
    };
    const results = await lookupContacts("test-token", "first", fetcher);
    expect(url?.origin).toBe("https://people.googleapis.com");
    expect(url?.searchParams.get("readMask")).toBe("names,emailAddresses");
    expect(url?.searchParams.get("query")).toBe("first");
    expect(results).toEqual([{ name: "First Person", email: "person@example.com" }]);
  });

  it("lists the signed-in user's groups and preserves pagination", async () => {
    let url: URL | undefined;
    const fetcher: typeof fetch = async (target) => {
      url = new URL(String(target));
      return Response.json({ groups: [{ name: "Team", email: "team@example.com" }], nextPageToken: "next-page" });
    };
    const result = await lookupGroups("test-token", "person@example.com", undefined, fetcher);
    expect(url?.origin).toBe("https://admin.googleapis.com");
    expect(url?.searchParams.get("userKey")).toBe("person@example.com");
    expect(result).toEqual({ groups: [{ name: "Team", email: "team@example.com" }], nextPageToken: "next-page" });
  });

  it("does not expose provider error bodies", async () => {
    await expect(
      lookupContacts("test-token", "person", async () => new Response("sensitive response", { status: 403 })),
    ).rejects.toThrow("Lookup unavailable");
  });
});
