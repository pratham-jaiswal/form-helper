import { z } from "zod";

const questionTitle = z.string().trim().min(1).max(500);
const option = z.string().trim().min(1).max(300);

const textQuestion = z.strictObject({
  title: questionTitle,
  type: z.enum(["SHORT_TEXT", "PARAGRAPH"]),
  required: z.boolean(),
});

const choiceQuestion = z.strictObject({
  title: questionTitle,
  type: z.enum(["RADIO", "CHECKBOX"]),
  required: z.boolean(),
  options: z.array(option).min(2).max(20).refine(
    (options) => new Set(options.map((value) => value.toLocaleLowerCase())).size === options.length,
    "Options must be distinct",
  ),
});

export const formSpecSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  collectEmail: z.boolean().default(false),
  items: z.array(z.union([textQuestion, choiceQuestion])).min(1).max(30),
});

export type FormSpec = z.infer<typeof formSpecSchema>;