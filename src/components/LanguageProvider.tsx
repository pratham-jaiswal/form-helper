"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { isSupportedLanguage, type Language } from "../lib/i18n";

export const LANGUAGE_STORAGE_KEY = "formhelper-language";
export const LANGUAGE_COOKIE_NAME = "formhelper_lang";
export const LANGUAGE_EVENT = "formhelper-language-change";

type LanguageContextValue = {
  language: Language;
  setLanguage: (next: Language) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function persistLanguage(next: Language) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors in restricted environments
  }
  try {
    document.cookie = `${LANGUAGE_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
  window.dispatchEvent(new CustomEvent(LANGUAGE_EVENT, { detail: next }));
}

export function LanguageProvider({
  initialLanguage = "en",
  children,
}: {
  initialLanguage?: Language;
  children: ReactNode;
}) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (isSupportedLanguage(saved) && saved !== initialLanguage) {
          setLanguageState(saved);
          document.cookie = `${LANGUAGE_COOKIE_NAME}=${saved}; path=/; max-age=31536000; SameSite=Lax`;
        }
      } catch {
        // Ignore storage errors
      }
    });

    const onStorage = (event: StorageEvent) => {
      if (event.key === LANGUAGE_STORAGE_KEY && isSupportedLanguage(event.newValue)) {
        setLanguageState(event.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
    };
  }, [initialLanguage]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    persistLanguage(next);
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguageContext() {
  return useContext(LanguageContext);
}
