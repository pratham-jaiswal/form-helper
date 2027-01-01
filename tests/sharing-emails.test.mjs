import assert from "node:assert/strict";
import test from "node:test";
import { mergeSharingEmails } from "../src/lib/sharing-emails.ts";

test("adds comma-separated addresses and ignores blank entries", () => {
  assert.deepEqual(mergeSharingEmails(["first@example.com"], " second@example.com, , third@example.com "), [
    "first@example.com", "second@example.com", "third@example.com",
  ]);
});

test("deduplicates addresses without changing their original spelling", () => {
  assert.deepEqual(mergeSharingEmails(["First@example.com"], "first@EXAMPLE.com, other@example.com"), [
    "First@example.com", "other@example.com",
  ]);
});

test("keeps invalid entries available for correction", () => {
  assert.deepEqual(mergeSharingEmails([], "not-an-email, person@example.com"), ["not-an-email", "person@example.com"]);
});