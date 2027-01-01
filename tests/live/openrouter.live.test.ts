import { describe, expect, it } from "vitest";
import { callAgent } from "@/lib/openrouter";

try {
  process.loadEnvFile(".env");
} catch {}

const apiKey = process.env.OPENROUTER_API_KEY?.trim();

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

async function generateLiveTtsWav(key: string, text: string): Promise<Buffer | null> {
  const models = (process.env.OPENROUTER_TTS_MODELS ?? "openai/gpt-audio-mini,openai/gpt-audio")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  for (const model of models) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        stream: true,
        modalities: ["text", "audio"],
        audio: { voice: "alloy", format: "pcm16" },
        messages: [
          { role: "system", content: "Read the user's English text aloud clearly, word for word." },
          { role: "user", content: text },
        ],
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok || !response.body) continue;
    const raw = await response.text();
    const chunks: Buffer[] = [];
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const parsed = JSON.parse(payload) as { choices?: Array<{ delta?: { audio?: { data?: unknown } } }> };
        const data = parsed.choices?.[0]?.delta?.audio?.data;
        if (typeof data === "string" && data.length > 0) chunks.push(Buffer.from(data, "base64"));
      } catch {}
    }
    if (chunks.length) return pcm16ToWav(Buffer.concat(chunks));
  }
  return null;
}

describe("live OpenRouter integration", () => {
  it.skipIf(!apiKey)("generates a valid FormSpec via configured chat models", async () => {
    const result = await callAgent({
      apiKey: apiKey!,
      message: "Create a simple 1-question form asking for Full Name (required short text).",
      language: "en",
      models: process.env.OPENROUTER_CHAT_MODELS,
    });
    expect(["needs_info", "ready_to_create"]).toContain(result.status);
    expect(result.reply_to_user.length).toBeGreaterThan(0);
    if (result.form_spec) {
      expect(result.form_spec.items.length).toBeGreaterThan(0);
    }
  }, 30000);

  it.skipIf(!apiKey)("generates TTS audio and transcribes it back via STT models", async () => {
    const wav = await generateLiveTtsWav(apiKey!, "Create a feedback form.");
    expect(wav).not.toBeNull();

    const sttModels = (
      process.env.OPENROUTER_STT_MODELS
      ?? "google/gemini-3.5-flash-lite,google/gemini-2.5-flash-lite,openai/gpt-audio-mini,openai/gpt-audio"
    )
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    let transcript = "";
    for (const model of sttModels) {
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
                { type: "text", text: "Transcribe this English speech accurately. Return only the spoken text, nothing else." },
                { type: "input_audio", input_audio: { data: wav!.toString("base64"), format: "wav" } },
              ],
            },
          ],
          max_tokens: 200,
          temperature: 0,
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) continue;
      const data = (await response.json()) as { choices?: Array<{ message?: { content?: unknown } }> };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content === "string" && content.trim()) {
        transcript = content.trim();
        break;
      }
    }

    expect(transcript.toLowerCase()).toContain("feedback");
  }, 45000);
});
