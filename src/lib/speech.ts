import type { Language } from "./i18n.ts";

export type VoiceCandidate = {
  name: string;
  lang: string;
  localService: boolean;
};

export function scoreVoice(voice: VoiceCandidate, lowerLocale: string): number {
  let score = 0;
  if (voice.lang.toLowerCase() === lowerLocale) score += 4;
  if (/natural|neural|google|microsoft/i.test(voice.name)) score += 3;
  if (!voice.localService) score += 1;
  return score;
}

export function pickBestVoice<T extends VoiceCandidate>(voices: T[], language: Language, locale: string): T | undefined {
  const lowerLocale = locale.toLowerCase();
  const candidates = voices.filter(
    (voice) => voice.lang.toLowerCase() === lowerLocale || voice.lang.toLowerCase().startsWith(`${language}-`) || voice.lang.toLowerCase() === language,
  );
  if (!candidates.length) return undefined;
  return [...candidates].sort((a, b) => scoreVoice(b, lowerLocale) - scoreVoice(a, lowerLocale))[0];
}

export function splitSpeechChunks(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const parts = trimmed
    .split(/(?<=[.!?।])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length ? parts : [trimmed];
}
