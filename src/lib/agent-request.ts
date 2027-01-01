import { z } from "zod";
import { formSpecSchema } from "./form-spec.ts";
import { languageCodes } from "./i18n.ts";

export const agentRequestSchema = z.strictObject({
  message: z.string().trim().min(1).max(4000),
  language: z.enum(languageCodes),
  history: z.array(z.strictObject({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(4000),
  })).max(6).default([]),
  draft: formSpecSchema.nullable().optional(),
  webSearch: z.boolean().default(false),
});

export function isSameOrigin(origin: string | null, expected: string): boolean {
  try {
    return origin !== null && origin === new URL(expected).origin;
  } catch {
    return false;
  }
}