import { z } from "zod";
import { getLanguageMeta, languageCodes } from "../../../lib/i18n.ts";
import { requestIdentity } from "../../../lib/request-auth.ts";
import { readJsonBody } from "../../../lib/request-body.ts";

export const runtime = "nodejs";

const DEFAULT_TTS_MODELS = ["openai/gpt-audio-mini", "openai/gpt-audio"];

const ttsRequestSchema = z.strictObject({
  text: z.string().trim().min(1).max(1000),
  language: z.enum(languageCodes).default("en"),
});

function resolveTtsModels(): string[] {
  const raw = process.env.OPENROUTER_TTS_MODELS?.trim();
  if (!raw) return DEFAULT_TTS_MODELS;
  const parsed = raw.split(",").map((item) => item.trim()).filter(Boolean);
  return parsed.length ? [...new Set(parsed)] : DEFAULT_TTS_MODELS;
}

export async function POST(request: Request) {
  const identity = await requestIdentity(request);
  if (!identity) return Response.json({ error: "Not allowed" }, { status: 403 });

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = ttsRequestSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });

  const { loadGoogleCredentials } = await import("../../../lib/session.ts");
  const { withinRateLimit } = await import("../../../lib/rate-limit.ts");
  const credentials = await loadGoogleCredentials();
  if (!credentials) return Response.json({ error: "Please connect your Google account." }, { status: 401 });
  if (!(await withinRateLimit("tts", credentials.sub, 30, 60))) {
    return Response.json({ error: "Please wait a moment and try again." }, { status: 429 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return Response.json({ error: "Speech synthesis is not set up yet." }, { status: 503 });

  const langName = getLanguageMeta(parsed.data.language).sttName;
  const models = resolveTtsModels();

  try {
    for (const model of models) {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          modalities: ["text", "audio"],
          audio: { voice: "alloy", format: "mp3" },
          messages: [
            {
              role: "system",
              content: `Read the user's ${langName} text aloud clearly and naturally, word for word, without adding any extra words.`,
            },
            { role: "user", content: parsed.data.text },
          ],
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (response.status === 401) {
        return Response.json({ error: "OpenRouter authentication failed." }, { status: 502 });
      }
      if (!response.ok) continue;

      const data = (await response.json()) as {
        choices?: Array<{ message?: { audio?: { data?: unknown } } }>;
      };
      const audioBase64 = data.choices?.[0]?.message?.audio?.data;
      if (typeof audioBase64 === "string" && audioBase64.length > 0) {
        const audioBytes = Buffer.from(audioBase64, "base64");
        return new Response(audioBytes, {
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "no-store",
          },
        });
      }
    }
    return Response.json({ error: "Speech synthesis unavailable." }, { status: 502 });
  } catch {
    return Response.json({ error: "Speech synthesis unavailable." }, { status: 502 });
  }
}
