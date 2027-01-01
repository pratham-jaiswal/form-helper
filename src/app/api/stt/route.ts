import { getLanguageMeta, isSupportedLanguage } from "../../../lib/i18n.ts";
import { requestIdentity } from "../../../lib/request-auth.ts";

export const runtime = "nodejs";

const sttCounts = new Map<string, { count: number; reset: number }>();

function withinSttRateLimit(sub: string): boolean {
  const now = Date.now();
  for (const [key, value] of sttCounts) if (value.reset <= now) sttCounts.delete(key);
  const current = sttCounts.get(sub);
  if (current && current.count >= 20) return false;
  if (!current && sttCounts.size >= 2000) return false;
  sttCounts.set(sub, current ? { ...current, count: current.count + 1 } : { count: 1, reset: now + 60000 });
  return true;
}

const DEFAULT_STT_MODELS = [
  "google/gemini-3.5-flash-lite",
  "google/gemini-2.5-flash-lite",
  "openai/gpt-audio-mini",
  "openai/gpt-audio",
];

function resolveSttModels(): string[] {
  const raw = process.env.OPENROUTER_STT_MODELS?.trim();
  if (!raw) return DEFAULT_STT_MODELS;
  const parsed = raw.split(",").map((item) => item.trim()).filter(Boolean);
  return parsed.length ? [...new Set(parsed)] : DEFAULT_STT_MODELS;
}

function audioFormatFromMime(mime: string): "webm" | "ogg" | "mp3" | "wav" {
  const lower = mime.toLowerCase();
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("mp3") || lower.includes("mpeg")) return "mp3";
  if (lower.includes("wav")) return "wav";
  return "webm";
}

export async function POST(request: Request) {
  const identity = await requestIdentity(request);
  if (!identity) return Response.json({ error: "Not allowed" }, { status: 403 });

  const { loadGoogleCredentials } = await import("../../../lib/session.ts");
  const credentials = await loadGoogleCredentials();
  if (!credentials) return Response.json({ error: "Please connect your Google account." }, { status: 401 });
  if (!withinSttRateLimit(credentials.sub)) {
    return Response.json({ error: "Please wait a moment and try again." }, { status: 429 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return Response.json({ error: "Speech transcription is not set up yet." }, { status: 503 });
  }

  try {
    const formData = await request.formData();
    const audio = formData.get("audio");
    const rawLang = formData.get("language");
    const language = getLanguageMeta(isSupportedLanguage(rawLang) ? rawLang : "en").sttName;
    if (!(audio instanceof Blob) || audio.size === 0 || audio.size > 10 * 1024 * 1024) {
      return Response.json({ error: "Invalid audio recording." }, { status: 400 });
    }

    const bytes = Buffer.from(await audio.arrayBuffer()).toString("base64");
    const format = audioFormatFromMime(audio.type);
    const models = resolveSttModels();

    for (const model of models) {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Transcribe this ${language} speech accurately. Return only the spoken text, nothing else.`,
                },
                {
                  type: "input_audio",
                  input_audio: { data: bytes, format },
                },
              ],
            },
          ],
          max_tokens: 400,
          temperature: 0,
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (response.status === 401) {
        return Response.json({ error: "OpenRouter authentication failed." }, { status: 502 });
      }
      if (!response.ok) continue;

      const data = (await response.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content === "string") {
        return Response.json({ text: content.trim() }, { headers: { "Cache-Control": "no-store" } });
      }
    }

    return Response.json({ error: "Could not transcribe audio. Please try again." }, { status: 502 });
  } catch {
    return Response.json({ error: "Could not transcribe audio. Please try again." }, { status: 502 });
  }
}
