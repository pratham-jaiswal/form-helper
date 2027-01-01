import { describe, expect, it } from "vitest";
import { pickBestVoice, splitSpeechChunks } from "@/lib/speech";

describe("speech helpers", () => {
  it("picks exact-locale natural/neural voice over generic local voice", () => {
    const voices = [
      { name: "Generic English", lang: "en-US", localService: true },
      { name: "Microsoft Neerja Natural", lang: "en-IN", localService: false },
      { name: "Basic en-IN", lang: "en-IN", localService: true },
    ];
    expect(pickBestVoice(voices, "en", "en-IN")?.name).toBe("Microsoft Neerja Natural");
  });

  it("returns undefined when no voice matches the requested language", () => {
    const voices = [{ name: "English", lang: "en-US", localService: true }];
    expect(pickBestVoice(voices, "hi", "hi-IN")).toBeUndefined();
  });

  it("splits English and Hindi sentences into clean speech chunks", () => {
    expect(splitSpeechChunks("First sentence. Second question? Third!")).toEqual([
      "First sentence.",
      "Second question?",
      "Third!",
    ]);
    expect(splitSpeechChunks("पहला वाक्य। दूसरा वाक्य!")).toEqual(["पहला वाक्य।", "दूसरा वाक्य!"]);
    expect(splitSpeechChunks("   ")).toEqual([]);
  });
});
