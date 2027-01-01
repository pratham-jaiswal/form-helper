import assert from "node:assert/strict";
import test from "node:test";
import { pickBestVoice, splitSpeechChunks } from "../src/lib/speech.ts";

test("picks exact-locale natural/neural voice over generic local voice", () => {
  const voices = [
    { name: "Generic English", lang: "en-US", localService: true },
    { name: "Microsoft Neerja Natural", lang: "en-IN", localService: false },
    { name: "Basic en-IN", lang: "en-IN", localService: true },
  ];
  const chosen = pickBestVoice(voices, "en", "en-IN");
  assert.equal(chosen?.name, "Microsoft Neerja Natural");
});

test("returns undefined when no voice matches the requested language", () => {
  const voices = [{ name: "English", lang: "en-US", localService: true }];
  assert.equal(pickBestVoice(voices, "hi", "hi-IN"), undefined);
});

test("splits English and Hindi sentences into clean speech chunks", () => {
  assert.deepEqual(
    splitSpeechChunks("First sentence. Second question? Third!"),
    ["First sentence.", "Second question?", "Third!"],
  );
  assert.deepEqual(
    splitSpeechChunks("पहला वाक्य। दूसरा वाक्य!"),
    ["पहला वाक्य।", "दूसरा वाक्य!"],
  );
  assert.deepEqual(splitSpeechChunks("   "), []);
});
