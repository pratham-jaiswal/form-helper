"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LANGUAGE_EVENT,
  LANGUAGE_STORAGE_KEY,
  persistLanguage,
  useLanguageContext,
} from "../components/LanguageProvider";
import { isSupportedLanguage, type Language } from "../lib/i18n";

export function useLanguage(initial: Language = "en"): [Language, (next: Language) => void] {
  const context = useLanguageContext();
  const [fallbackLanguage, setFallbackLanguage] = useState<Language>(initial);

  useEffect(() => {
    if (context) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (isSupportedLanguage(saved)) setFallbackLanguage(saved);
      } catch {
        // Ignore storage errors in restricted environments
      }
    });

    const onCustomChange = (event: Event) => {
      const next = (event as CustomEvent<unknown>).detail;
      if (isSupportedLanguage(next)) setFallbackLanguage(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === LANGUAGE_STORAGE_KEY && isSupportedLanguage(event.newValue)) {
        setFallbackLanguage(event.newValue);
      }
    };

    window.addEventListener(LANGUAGE_EVENT, onCustomChange);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.removeEventListener(LANGUAGE_EVENT, onCustomChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [context]);

  const setFallback = useCallback((next: Language) => {
    setFallbackLanguage(next);
    persistLanguage(next);
  }, []);

  return context ? [context.language, context.setLanguage] : [fallbackLanguage, setFallback];
}
