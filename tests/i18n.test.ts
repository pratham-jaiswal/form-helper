import { describe, expect, it } from "vitest";
import { getLanguageMeta, isSupportedLanguage, languageCodes, supportedLanguages, translations } from "@/lib/i18n";

describe("i18n", () => {
  it("every supported language has a complete translation entry", () => {
    expect(languageCodes.length).toBeGreaterThanOrEqual(2);
    for (const lang of supportedLanguages) {
      expect(isSupportedLanguage(lang.code)).toBe(true);
      const entry = translations[lang.code];
      expect(entry).toBeDefined();
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.voiceReplies.length).toBeGreaterThan(0);
      expect(entry.defaultSuggestions.length).toBeGreaterThan(0);
    }
  });

  it("rejects unsupported language codes and falls back cleanly", () => {
    expect(isSupportedLanguage("xx")).toBe(false);
    expect(isSupportedLanguage(null)).toBe(false);
    expect(getLanguageMeta("en").speechLocale).toBe("en-IN");
  });
});
