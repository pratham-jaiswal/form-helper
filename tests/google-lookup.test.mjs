import assert from "node:assert/strict";
import test from "node:test";
import { lookupContacts, lookupGroups } from "../src/lib/google-lookup.ts";

test("searches contacts with bounded fields and deduplicated email results", async () => {
  let url;
  const fetcher = async (target) => {
    url = new URL(target);
    return Response.json({ results: [
      { person: { names: [{ displayName: "First Person" }], emailAddresses: [{ value: "person@example.com" }] } },
      { person: { emailAddresses: [{ value: "PERSON@example.com" }, { value: "not-an-email" }] } },
    ] });
  };
  const results = await lookupContacts("test-token", "first", fetcher);
  assert.equal(url.origin, "https://people.googleapis.com");
  assert.equal(url.searchParams.get("readMask"), "names,emailAddresses");
  assert.equal(url.searchParams.get("query"), "first");
  assert.deepEqual(results, [{ name: "First Person", email: "person@example.com" }]);
});

test("lists the signed-in user's groups and preserves pagination", async () => {
  let url;
  const fetcher = async (target) => {
    url = new URL(target);
    return Response.json({ groups: [{ name: "Team", email: "team@example.com" }], nextPageToken: "next-page" });
  };
  const result = await lookupGroups("test-token", "person@example.com", undefined, fetcher);
  assert.equal(url.origin, "https://admin.googleapis.com");
  assert.equal(url.searchParams.get("userKey"), "person@example.com");
  assert.deepEqual(result, { groups: [{ name: "Team", email: "team@example.com" }], nextPageToken: "next-page" });
});

test("does not expose provider error bodies", async () => {
  await assert.rejects(lookupContacts("test-token", "person", async () => new Response("sensitive response", { status: 403 })), { message: "Lookup unavailable" });
});