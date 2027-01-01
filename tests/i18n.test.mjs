import assert from "node:assert/strict";
import test from "node:test";
import { getLanguageMeta, isSupportedLanguage, languageCodes, supportedLanguages, translations } from "../src/lib/i18n.ts";

test("every supported language has a complete translation entry", () => {
  assert.ok(languageCodes.length >= 2);
  for (const lang of supportedLanguages) {
    assert.equal(isSupportedLanguage(lang.code), true);
    const entry = translations[lang.code];
    assert.ok(entry);
    assert.ok(entry.title.length > 0);
    assert.ok(entry.voiceReplies.length > 0);
    assert.ok(entry.defaultSuggestions.length > 0);
  }
});

test("rejects unsupported language codes and falls back cleanly", () => {
  assert.equal(isSupportedLanguage("xx"), false);
  assert.equal(isSupportedLanguage(null), false);
  assert.equal(getLanguageMeta("en").speechLocale, "en-IN");
});
