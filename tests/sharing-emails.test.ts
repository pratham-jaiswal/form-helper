import { describe, expect, it } from "vitest";
import { mergeSharingEmails } from "@/lib/sharing-emails";

describe("mergeSharingEmails", () => {
  it("adds comma-separated addresses and ignores blank entries", () => {
    expect(mergeSharingEmails(["first@example.com"], " second@example.com, , third@example.com ")).toEqual([
      "first@example.com",
      "second@example.com",
      "third@example.com",
    ]);
  });

  it("deduplicates addresses without changing their original spelling", () => {
    expect(mergeSharingEmails(["First@example.com"], "first@EXAMPLE.com, other@example.com")).toEqual([
      "First@example.com",
      "other@example.com",
    ]);
  });

  it("keeps invalid entries available for correction", () => {
    expect(mergeSharingEmails([], "not-an-email, person@example.com")).toEqual([
      "not-an-email",
      "person@example.com",
    ]);
  });
});
