import { z } from "zod";
import { formSpecSchema } from "./form-spec.ts";
import { languageCodes } from "./i18n.ts";

export const agentRequestSchema = z.strictObject({
  message: z.string().trim().min(1).max(4000),
  language: z.enum(languageCodes),
  history: z.array(z.strictObject({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(4000),
  })).max(24).default([]),
  summary: z.string().trim().max(2000).nullable().optional(),
  draft: formSpecSchema.nullable().optional(),
  webSearch: z.boolean().default(false),
  sharing: z.strictObject({
    mode: z.enum(["restricted", "anyone", "specific", "group"]),
    emails: z.array(z.string().trim().max(320)).max(50).optional(),
    group: z.string().trim().max(320).nullable().optional(),
  }).nullable().optional(),
});

export function isSameOrigin(origin: string | null, expected: string): boolean {
  try {
    return origin !== null && origin === new URL(expected).origin;
  } catch {
    return false;
  }
}