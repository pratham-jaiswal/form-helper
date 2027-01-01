import { getLanguageMeta, isSupportedLanguage } from "../../../lib/i18n.ts";
import { requestIdentity } from "../../../lib/request-auth.ts";

export const runtime = "nodejs";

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

  const { DeviceInUseError, loadGoogleCredentials, withActiveDeviceLock } = await import("../../../lib/session.ts");
  const { withinRateLimit } = await import("../../../lib/rate-limit.ts");
  const credentials = await loadGoogleCredentials();
  if (!credentials) return Response.json({ error: "Please connect your Google account." }, { status: 401 });
  if (!(await withinRateLimit("stt", credentials.sub, 30, 60))) {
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

    return await withActiveDeviceLock(credentials.sub, async () => {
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
    });
  } catch (error) {
    if (error instanceof DeviceInUseError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return Response.json({ error: "Could not transcribe audio. Please try again." }, { status: 502 });
  }
}
