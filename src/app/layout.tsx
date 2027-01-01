import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { Manrope, Noto_Sans_Devanagari } from "next/font/google";
import { LANGUAGE_COOKIE_NAME, LanguageProvider } from "../components/LanguageProvider";
import { isSupportedLanguage, type Language } from "../lib/i18n";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FormHelper",
  description: "Create Google Forms with a little help.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const savedLang = cookieStore.get(LANGUAGE_COOKIE_NAME)?.value;
  const initialLanguage: Language = isSupportedLanguage(savedLang) ? savedLang : "en";
  const year = new Date().getFullYear();
  const yearLabel = year > 2026 ? `2026–${year}` : "2026";
  return (
    <html lang={initialLanguage} className={`${manrope.variable} ${devanagari.variable}`} suppressHydrationWarning>
      <body>
        <LanguageProvider initialLanguage={initialLanguage}>
          {children}
          <footer className="site-footer">
            <p className="footer-main">
              <span className="footer-brand">© {yearLabel} FormHelper</span>

              <span className="footer-builtby">
                by Pratham Jaiswal (MaxxDevs)
              </span>

              <a
                className="footer-support"
                href="https://www.patreon.com/collection/1819237"
                target="_blank"
                rel="noopener noreferrer"
              >
                Support Me
              </a>
            </p>
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
