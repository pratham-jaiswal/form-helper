"use client";

import { useCallback, useEffect, useState } from "react";
import { isSupportedLanguage, type Language } from "../lib/i18n";

const STORAGE_KEY = "formhelper-language";
const LANGUAGE_EVENT = "formhelper-language-change";

export function useLanguage(initial: Language = "en"): [Language, (next: Language) => void] {
  const [language, setLanguageState] = useState<Language>(initial);

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (isSupportedLanguage(saved)) setLanguageState(saved);
      } catch {
        // Ignore storage errors in restricted environments
      }
    };
    syncFromStorage();

    const onCustomChange = (event: Event) => {
      const next = (event as CustomEvent<unknown>).detail;
      if (isSupportedLanguage(next)) setLanguageState(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && isSupportedLanguage(event.newValue)) {
        setLanguageState(event.newValue);
      }
    };

    window.addEventListener(LANGUAGE_EVENT, onCustomChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(LANGUAGE_EVENT, onCustomChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent(LANGUAGE_EVENT, { detail: next }));
  }, []);

  return [language, setLanguage];
}
