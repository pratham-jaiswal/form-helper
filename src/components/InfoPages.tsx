"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CircleDot, Code2, Heart, Mail } from "lucide-react";
import { useLanguage } from "../hooks/use-language";
import { translations } from "../lib/i18n";
import { Navbar } from "./Navbar";

function InfoShell({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useLanguage("en");
  const text = translations[language];

  return (
    <div className="app" lang={language}>
      <Navbar language={language} onLanguageChange={setLanguage} />
      <main className="workspace">
        <article className="info-card">
          <Link href="/" className="info-back">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{text.nav.backToHome}</span>
          </Link>
          {children}
        </article>
      </main>
    </div>
  );
}

export function AboutView() {
  const [language] = useLanguage("en");
  const copy = translations[language].pages.about;

  return (
    <InfoShell>
      <h1>{copy.title}</h1>
      <p className="info-lead">{copy.lead}</p>

      <section>
        <h2>{copy.featuresHeading}</h2>
        <ul>
          {copy.features.map((item) => (
            <li key={item.title}>
              <strong>{item.title}</strong> {item.body}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{copy.privacyHeading}</h2>
        <p>
          {copy.privacyBodyPrefix}
          <Link href="/privacy">{copy.privacyLink}</Link>
          {copy.privacyBodyMid}
          <Link href="/terms">{copy.termsLink}</Link>
          {copy.privacyBodySuffix}
        </p>
      </section>

      <section>
        <h2>{copy.creatorHeading}</h2>
        <p>
          {copy.creatorPrefix}
          <a
            href="https://www.patreon.com/collection/1819237"
            target="_blank"
            rel="noopener noreferrer"
          >
            {copy.patreonLink}
          </a>
          {copy.creatorMid}
          <Link href="/contact">{copy.contactLink}</Link>
          {copy.creatorSuffix}
        </p>
      </section>
    </InfoShell>
  );
}

export function PrivacyView() {
  const [language] = useLanguage("en");
  const { englishGovernsNote, privacy: copy } = translations[language].pages;

  return (
    <InfoShell>
      <h1>{copy.title}</h1>
      <p className="info-lead">{copy.lead}</p>
      {englishGovernsNote && <p className="info-note">{englishGovernsNote}</p>}

      <section>
        <h2>{language === "hi" ? "1. FormHelper कौन संचालित करता है" : "1. Who operates FormHelper"}</h2>
        <p>
          {copy.contactPromptPrefix}
          <Link href="/contact">{copy.contactLink}</Link>
          {copy.contactPromptSuffix}
        </p>
      </section>

      {copy.sections.slice(0, -1).map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {section.items && (
            <ul>
              {section.items.map((item) => (
                <li key={item.label}>
                  <strong>{item.label}</strong> {item.body}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section>
        <h2>{copy.childrenHeading}</h2>
        <p>
          {copy.childrenPrefix}
          <Link href="/contact">{copy.childrenContactLink}</Link>
          {copy.childrenSuffix}
        </p>
      </section>

      {copy.sections.slice(-1).map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      ))}

      <p className="info-updated">
        <strong>{copy.lastUpdatedLabel}</strong> {copy.lastUpdatedDate}
      </p>
    </InfoShell>
  );
}

export function TermsView() {
  const [language] = useLanguage("en");
  const { englishGovernsNote, terms: copy } = translations[language].pages;

  return (
    <InfoShell>
      <h1>{copy.title}</h1>
      <p className="info-lead">{copy.lead}</p>
      {englishGovernsNote && <p className="info-note">{englishGovernsNote}</p>}

      {copy.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          <p>{section.body}</p>
        </section>
      ))}

      <p className="info-updated">
        <strong>{copy.lastUpdatedLabel}</strong> {copy.lastUpdatedDate}
      </p>
    </InfoShell>
  );
}

export function ContactView() {
  const [language] = useLanguage("en");
  const copy = translations[language].pages.contact;

  return (
    <InfoShell>
      <h1>{copy.title}</h1>
      <p className="info-lead">{copy.lead}</p>

      <div className="contact-box">
        <div className="contact-row">
          <Mail size={18} aria-hidden="true" />
          <div>
            <strong>{copy.emailLabel}</strong>
            <p>
              <a href="mailto:contact@prathamjaiswal.com">
                contact@prathamjaiswal.com
              </a>
            </p>
          </div>
        </div>
        <div className="contact-row">
          <Code2 size={18} aria-hidden="true" />
          <div>
            <strong>{copy.sourceCodeLabel}</strong>
            <p>
              <a
                href="https://github.com/pratham-jaiswal/form-helper"
                target="_blank"
                rel="noopener noreferrer"
              >
                {copy.sourceCodeLink}
              </a>
            </p>
          </div>
        </div>
        <div className="contact-row">
          <CircleDot size={18} aria-hidden="true" />
          <div>
            <strong>{copy.issuesLabel}</strong>
            <p>
              <a
                href="https://github.com/pratham-jaiswal/form-helper/issues"
                target="_blank"
                rel="noopener noreferrer"
              >
                {copy.issuesLink}
              </a>
            </p>
          </div>
        </div>
        <div className="contact-row">
          <Heart size={18} aria-hidden="true" />
          <div>
            <strong>{copy.patreonLabel}</strong>
            <p>
              <a
                href="https://www.patreon.com/c/MaxxDevs"
                target="_blank"
                rel="noopener noreferrer"
              >
                {copy.patreonLink}
              </a>
            </p>
          </div>
        </div>
      </div>

      <section>
        <h2>{copy.maintainerHeading}</h2>
        <p>
          {copy.maintainerBodyPrefix}
          <Link href="/privacy">{copy.privacyLink}</Link>
          {copy.maintainerBodySuffix}
        </p>
      </section>
    </InfoShell>
  );
}
