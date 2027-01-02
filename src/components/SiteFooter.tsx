"use client";

import { useLanguage } from "../hooks/use-language";
import { translations } from "../lib/i18n";

export function SiteFooter() {
  const [language] = useLanguage();
  const text = translations[language];
  const year = new Date().getFullYear();
  const yearLabel = year > 2026 ? `2026–${year}` : "2026";

  return (
    <footer className="site-footer">
      <p className="footer-main">
        <span className="footer-brand">© {yearLabel} FormHelper</span>
        <span className="footer-builtby">by Pratham Jaiswal</span>
        <a
          className="footer-support"
          href="https://www.patreon.com/collection/1819237"
          target="_blank"
          rel="noopener noreferrer"
        >
          {text.footerSupport}
        </a>
      </p>
    </footer>
  );
}
