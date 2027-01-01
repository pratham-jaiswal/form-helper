import assert from "node:assert/strict";
import test from "node:test";
import { formSpecSchema } from "../src/lib/form-spec.ts";

const textQuestion = {
  title: "Your name",
  type: "SHORT_TEXT",
  required: true,
};

test("accepts a form with one clear question", () => {
  assert.equal(formSpecSchema.safeParse({ title: "Registration", items: [textQuestion] }).success, true);
});

test("requires distinct non-empty choices for choice questions", () => {
  const form = {
    title: "Registration",
    items: [{ title: "Day", type: "RADIO", required: false, options: ["Monday", "Monday"] }],
  };
  assert.equal(formSpecSchema.safeParse(form).success, false);
  form.items[0].options = ["Monday", "Tuesday"];
  assert.equal(formSpecSchema.safeParse(form).success, true);
});

test("rejects options on text questions and unknown fields", () => {
  assert.equal(formSpecSchema.safeParse({ title: "Test", items: [{ ...textQuestion, options: ["Yes"] }] }).success, false);
  assert.equal(formSpecSchema.safeParse({ title: "Test", items: [textQuestion], extra: true }).success, false);
});