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

function pcm16ToWav(pcm: Buffer, sampleRate = 24000): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function readAudioStream(response: Response): Promise<Buffer | null> {
  if (!response.body) return null;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const audioChunks: Buffer[] = [];
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { audio?: { data?: unknown } } }>;
        };
        const chunk = parsed.choices?.[0]?.delta?.audio?.data;
        if (typeof chunk === "string" && chunk.length > 0) {
          audioChunks.push(Buffer.from(chunk, "base64"));
        }
      } catch {
        // Ignore malformed SSE keepalive/partial lines
      }
    }
  }

  return audioChunks.length ? pcm16ToWav(Buffer.concat(audioChunks)) : null;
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

  const { DeviceInUseError, loadGoogleCredentials, withActiveDeviceLock } = await import("../../../lib/session.ts");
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
          stream: true,
          modalities: ["text", "audio"],
          audio: { voice: "alloy", format: "pcm16" },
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

      const wav = await readAudioStream(response);
      if (wav) {
        return new Response(new Uint8Array(wav), {
          headers: {
            "Content-Type": "audio/wav",
            "Cache-Control": "no-store",
          },
        });
      }
    }
    return Response.json({ error: "Speech synthesis unavailable." }, { status: 502 });
    });
  } catch (error) {
    if (error instanceof DeviceInUseError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    return Response.json({ error: "Speech synthesis unavailable." }, { status: 502 });
  }
}
