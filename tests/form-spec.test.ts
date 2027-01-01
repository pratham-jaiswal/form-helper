import { describe, expect, it } from "vitest";
import { formSpecSchema } from "@/lib/form-spec";

const textQuestion = {
  title: "Your name",
  type: "SHORT_TEXT",
  required: true,
};

describe("formSpecSchema", () => {
  it("accepts a form with one clear question", () => {
    expect(formSpecSchema.safeParse({ title: "Registration", items: [textQuestion] }).success).toBe(true);
  });

  it("requires distinct non-empty choices for choice questions", () => {
    const form = {
      title: "Registration",
      items: [{ title: "Day", type: "RADIO", required: false, options: ["Monday", "Monday"] }],
    };
    expect(formSpecSchema.safeParse(form).success).toBe(false);
    form.items[0].options = ["Monday", "Tuesday"];
    expect(formSpecSchema.safeParse(form).success).toBe(true);
  });

  it("rejects options on text questions and unknown fields", () => {
    expect(formSpecSchema.safeParse({ title: "Test", items: [{ ...textQuestion, options: ["Yes"] }] }).success).toBe(false);
    expect(formSpecSchema.safeParse({ title: "Test", items: [textQuestion], extra: true }).success).toBe(false);
  });
});
