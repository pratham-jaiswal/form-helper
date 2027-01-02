"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, ChevronDown, Languages, LockKeyhole, LogOut, Menu, Moon, SquarePen, Sun, X } from "lucide-react";
import { useLanguage } from "../hooks/use-language";
import {
  CONTOUR_WAVE_CONFIG,
  buildTopographicContours,
  buildWaveClipKeyframes,
  evaluateCubicBezier,
} from "../lib/contour-wave";
import { getLanguageMeta, supportedLanguages, translations, type Language } from "../lib/i18n";

export type NavbarAccountMenu = {
  email: string | null;
  privacyNote: string;
  canNewChat: boolean;
  onNewChat: () => void;
  onSignOut: () => void;
  newChatLabel: string;
  signOutLabel: string;
};

type NavbarProps = {
  language?: Language;
  onLanguageChange?: (language: Language) => void;
  menuAccount?: NavbarAccountMenu;
};

type IndicatorRect = { left: number; top: number; width: number; height: number };
let lastIndicatorRect: IndicatorRect | null = null;

export function Navbar({
  language: controlledLanguage,
  onLanguageChange,
  menuAccount,
}: NavbarProps = {}) {
  const [storedLanguage, setStoredLanguage] = useLanguage("en");
  const language = controlledLanguage ?? storedLanguage;
  const setLanguage = onLanguageChange ?? setStoredLanguage;
  const text = translations[language];
  const navLinks = [
    { href: "/", label: text.nav.home },
    { href: "/about", label: text.nav.about },
    { href: "/privacy", label: text.nav.privacy },
    { href: "/terms", label: text.nav.terms },
    { href: "/contact", label: text.nav.contact },
  ];
  const pathname = usePathname() || "/";
  const [pendingNav, setPendingNav] = useState<{ href: string; from: string } | null>(null);
  const activeHref = pendingNav && pendingNav.from === pathname ? pendingNav.href : pathname;
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [themeToggling, setThemeToggling] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const langTriggerRef = useRef<HTMLButtonElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuModalRef = useRef<HTMLDivElement>(null);
  const wasMenuOpenRef = useRef(false);
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const hasPositionedIndicator = useRef(false);
  const themeBtnRef = useRef<HTMLButtonElement>(null);
  const contourOverlayRef = useRef<HTMLDivElement>(null);
  const contourCanvasRef = useRef<HTMLCanvasElement>(null);
  const contourAnimRef = useRef<{
    runId: number;
    rafId: number | null;
    clipAnim: Animation | null;
    iconTimer: number | null;
    vt: { skipTransition?: () => void } | null;
  }>({ runId: 0, rafId: null, clipAnim: null, iconTimer: null, vt: null });

  useEffect(() => {
    const syncTheme = () => {
      const saved = localStorage.getItem("formhelper-theme");
      const resolved = saved === "dark" || saved === "light"
        ? saved
        : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      document.documentElement.dataset.theme = resolved;
      setTheme(resolved);
    };
    syncTheme();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => { if (!localStorage.getItem("formhelper-theme")) syncTheme(); };
    media.addEventListener("change", onSystemChange);
    const contourState = contourAnimRef.current;
    return () => {
      media.removeEventListener("change", onSystemChange);
      contourState.runId += 1;
      if (contourState.rafId !== null) window.cancelAnimationFrame(contourState.rafId);
      if (contourState.iconTimer !== null) window.clearTimeout(contourState.iconTimer);
      contourState.clipAnim?.cancel();
    };
  }, []);

  useEffect(() => {
    const updateIndicator = () => {
      const nav = navRef.current;
      const indicator = indicatorRef.current;
      if (!nav || !indicator) return;
      const activeLink = nav.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!activeLink || activeLink.offsetWidth === 0) {
        indicator.style.opacity = "0";
        return;
      }

      const nextRect: IndicatorRect = {
        left: activeLink.offsetLeft,
        top: activeLink.offsetTop,
        width: activeLink.offsetWidth,
        height: activeLink.offsetHeight,
      };

      if (!hasPositionedIndicator.current) {
        indicator.style.transition = "none";
        if (lastIndicatorRect) {
          indicator.style.width = `${lastIndicatorRect.width}px`;
          indicator.style.height = `${lastIndicatorRect.height}px`;
          indicator.style.transform = `translate3d(${lastIndicatorRect.left}px, ${lastIndicatorRect.top}px, 0)`;
          indicator.style.opacity = "1";
          void indicator.offsetWidth;
          indicator.style.transition = "";
        }
      } else {
        indicator.style.transition = "";
      }

      indicator.style.width = `${nextRect.width}px`;
      indicator.style.height = `${nextRect.height}px`;
      indicator.style.transform = `translate3d(${nextRect.left}px, ${nextRect.top}px, 0)`;
      indicator.style.opacity = "1";
      lastIndicatorRect = nextRect;

      if (!hasPositionedIndicator.current) {
        if (!lastIndicatorRect) void indicator.offsetWidth;
        indicator.style.transition = "";
        hasPositionedIndicator.current = true;
      }
    };

    const rafId = window.requestAnimationFrame(updateIndicator);
    window.addEventListener("resize", updateIndicator);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateIndicator);
    };
  }, [activeHref, language]);

  useEffect(() => {
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    if (menuOpen) {
      wasMenuOpenRef.current = true;
      const modal = menuModalRef.current;
      if (modal) {
        const focusable = modal.querySelectorAll<HTMLElement>(focusableSelector);
        focusable[0]?.focus();
      }

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setMenuOpen(false);
          return;
        }
        if (event.key !== "Tab" || !menuModalRef.current) return;

        const focusable = Array.from(
          menuModalRef.current.querySelectorAll<HTMLElement>(focusableSelector),
        );
        if (focusable.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !menuModalRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !menuModalRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      };

      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    }

    if (wasMenuOpenRef.current) {
      wasMenuOpenRef.current = false;
      const rafId = window.requestAnimationFrame(() => {
        menuTriggerRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, [menuOpen]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!langMenuRef.current?.contains(event.target as Node)) setLangMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLangMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [langMenuOpen]);

  function applyTheme(next: "light" | "dark") {
    localStorage.setItem("formhelper-theme", next);
    document.documentElement.dataset.theme = next;
    setTheme(next);
  }

  function cleanupContourOverlay() {
    const overlay = contourOverlayRef.current;
    if (overlay) {
      overlay.classList.remove("is-active");
      try {
        (overlay as HTMLDivElement & { hidePopover?: () => void }).hidePopover?.();
      } catch {
        // Ignore if popover is not currently open or unsupported
      }
    }
    const canvas = contourCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function runContourLinesAnimation(
    runId: number,
    nextTheme: "light" | "dark",
    width: number,
    height: number,
    originX: number,
    originY: number,
    maxCornerDist: number,
    seed: number,
    onMidpoint?: () => void,
    onComplete?: () => void,
  ) {
    const overlay = contourOverlayRef.current;
    const canvas = contourCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!overlay || !canvas || !ctx) {
      onMidpoint?.();
      onComplete?.();
      return;
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const levels = buildTopographicContours(
      width,
      height,
      originX,
      originY,
      maxCornerDist,
      CONTOUR_WAVE_CONFIG,
      seed,
    );

    overlay.classList.add("is-active");
    try {
      (overlay as HTMLDivElement & { showPopover?: () => void }).showPopover?.();
    } catch {
      // Fallback to fixed positioning when popover API is unavailable
    }

    const tokenStroke = getComputedStyle(document.documentElement)
      .getPropertyValue("--contour-stroke")
      .trim();
    const strokeRgb =
      tokenStroke || (nextTheme === "dark" ? "rgb(203, 213, 225)" : "rgb(51, 65, 85)");
    const startTime = performance.now();
    const {
      durationMs,
      baseOpacity,
      minorStrokeWidth,
      majorStrokeWidth,
      terrainAmplitude,
      leadBand,
      trailBand,
      easing,
    } = CONTOUR_WAVE_CONFIG;
    const maxSweep = 1 + terrainAmplitude + 0.08;
    let midpointFired = false;

    const tick = (now: number) => {
      if (contourAnimRef.current.runId !== runId) return;

      const raw = Math.min(1, (now - startTime) / durationMs);
      const eased = evaluateCubicBezier(raw, easing);

      if (!midpointFired && raw >= 0.34) {
        midpointFired = true;
        onMidpoint?.();
      }

      const fadeIn = Math.min(1, raw / 0.1);
      const fadeOut = raw > 0.72 ? Math.max(0, 1 - (raw - 0.72) / 0.28) : 1;
      const envelope = fadeIn * fadeOut;
      const waveFront = eased * maxSweep;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = strokeRgb;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (envelope > 0.005) {
        for (let i = 0; i < levels.length; i++) {
          const level = levels[i];
          const diff = level.elevation - waveFront;
          if (diff > leadBand || diff < -trailBand) continue;

          const norm = diff >= 0 ? 1 - diff / leadBand : 1 + diff / trailBand;
          const bandAlpha = norm * norm * (3 - 2 * norm);
          const weight = level.isMajor ? 1 : 0.62;
          const alpha = baseOpacity * weight * bandAlpha * envelope;

          if (alpha <= 0.01) continue;

          ctx.lineWidth = level.isMajor ? majorStrokeWidth : minorStrokeWidth;
          ctx.globalAlpha = alpha;
          ctx.stroke(level.path);
        }
      }
      ctx.globalAlpha = 1;

      if (raw < 1) {
        contourAnimRef.current.rafId = window.requestAnimationFrame(tick);
      } else {
        contourAnimRef.current.rafId = null;
        cleanupContourOverlay();
        onComplete?.();
      }
    };

    contourAnimRef.current.rafId = window.requestAnimationFrame(tick);
  }

  function toggleTheme() {
    if (themeToggling) return;
    const next = theme === "dark" ? "light" : "dark";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      applyTheme(next);
      return;
    }

    const state = contourAnimRef.current;
    state.runId += 1;
    const runId = state.runId;

    if (state.rafId !== null) {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.iconTimer !== null) {
      window.clearTimeout(state.iconTimer);
      state.iconTimer = null;
    }
    state.clipAnim?.cancel();
    state.clipAnim = null;
    state.vt?.skipTransition?.();
    state.vt = null;
    cleanupContourOverlay();

    const root = document.documentElement;
    delete root.dataset.contourWave;
    root.classList.remove("contour-wave-fallback");

    const width = window.innerWidth;
    const height = window.innerHeight;
    const rect = themeBtnRef.current?.getBoundingClientRect();
    const originX = rect ? rect.left + rect.width / 2 : width - 96;
    const originY = rect ? rect.top + rect.height / 2 : 30;
    const maxCornerDist = Math.hypot(
      Math.max(originX, width - originX),
      Math.max(originY, height - originY),
    );
    const seed = (runId * 13.37) % 1000;

    root.dataset.contourWave = next;
    setThemeToggling(true);

    const precomputedKeyframes = buildWaveClipKeyframes(
      width,
      height,
      originX,
      originY,
      maxCornerDist,
      CONTOUR_WAVE_CONFIG,
      seed,
    );

    const docWithVT = document as Document & {
      startViewTransition?: (callback: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
        skipTransition?: () => void;
      };
    };

    if (typeof docWithVT.startViewTransition === "function") {
      const transition = docWithVT.startViewTransition(() => {
        applyTheme(next);
      });
      state.vt = transition;

      transition.ready
        .then(() => {
          if (contourAnimRef.current.runId !== runId) return;

          state.clipAnim = root.animate(precomputedKeyframes, {
            duration: CONTOUR_WAVE_CONFIG.durationMs,
            easing: "linear",
            fill: "forwards",
            pseudoElement: "::view-transition-new(root)",
          });

          runContourLinesAnimation(
            runId,
            next,
            width,
            height,
            originX,
            originY,
            maxCornerDist,
            seed,
          );
        })
        .catch(() => {
          if (contourAnimRef.current.runId === runId) {
            cleanupContourOverlay();
            setThemeToggling(false);
          }
        });

      transition.finished.finally(() => {
        if (contourAnimRef.current.runId !== runId) return;
        state.clipAnim?.cancel();
        state.clipAnim = null;
        state.vt = null;
        cleanupContourOverlay();
        delete root.dataset.contourWave;
        setThemeToggling(false);
      });
      return;
    }

    root.classList.add("contour-wave-fallback");
    runContourLinesAnimation(
      runId,
      next,
      width,
      height,
      originX,
      originY,
      maxCornerDist,
      seed,
      () => applyTheme(next),
      () => {
        delete root.dataset.contourWave;
        root.classList.remove("contour-wave-fallback");
        setThemeToggling(false);
      },
    );
  }

  function handleLangListKeyDown(event: ReactKeyboardEvent<HTMLUListElement>) {
    const options = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'),
    );
    if (options.length === 0) return;

    const currentIndex = options.indexOf(document.activeElement as HTMLButtonElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % options.length;
      options[nextIndex].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prevIndex = currentIndex <= 0 ? options.length - 1 : currentIndex - 1;
      options[prevIndex].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      options[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      options[options.length - 1].focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setLangMenuOpen(false);
      langTriggerRef.current?.focus();
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden="true">
              <Check size={17} strokeWidth={3} />
            </span>
            <span>FormHelper</span>
          </Link>

          <nav className="topbar-nav" aria-label={text.nav.siteNav} ref={navRef}>
            <span ref={indicatorRef} className="topbar-nav-indicator" aria-hidden="true" />
            {navLinks.map((item) => {
              const active = activeHref === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  className={`topbar-link${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    if (item.href !== pathname) setPendingNav({ href: item.href, from: pathname });
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="top-controls">
            <div className="language-menu" ref={langMenuRef}>
              <button
                ref={langTriggerRef}
                type="button"
                className="language-trigger"
                aria-label={text.language}
                aria-haspopup="listbox"
                aria-expanded={langMenuOpen}
                onClick={() => setLangMenuOpen((open) => !open)}
              >
                <Languages size={15} aria-hidden="true" />
                <span className="pill-label-full">{getLanguageMeta(language).label}</span>
                <ChevronDown className="pill-label-full" size={14} aria-hidden="true" />
              </button>
              {langMenuOpen && (
                <ul
                  className="language-popover"
                  role="listbox"
                  aria-label={text.language}
                  onKeyDown={handleLangListKeyDown}
                >
                  {supportedLanguages.map((entry) => (
                    <li key={entry.code}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={entry.code === language}
                        onClick={() => {
                          setLanguage(entry.code);
                          setLangMenuOpen(false);
                        }}
                      >
                        <span>{entry.label}</span>
                        {entry.code === language && <Check size={14} aria-hidden="true" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              ref={themeBtnRef}
              type="button"
              disabled={themeToggling}
              className={`icon-button theme-toggle${themeToggling ? " is-toggling" : ""}`}
              aria-label={theme === "dark" ? text.lightTheme : text.darkTheme}
              title={theme === "dark" ? text.lightTheme : text.darkTheme}
              onClick={toggleTheme}
            >
              <span className="theme-toggle-icon" aria-hidden="true">
                {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
              </span>
            </button>

            <button
              ref={menuTriggerRef}
              type="button"
              className="icon-button mobile-menu-trigger"
              aria-label={text.nav.menu}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMenuOpen(false);
          }}
        >
          <div
            ref={menuModalRef}
            className="modal-card menu-modal"
            role="dialog"
            aria-modal="true"
            aria-label={text.nav.menu}
          >
            <div className="menu-modal-head">
              <span className="menu-modal-title">FormHelper</span>
              <button type="button" className="icon-button menu-close-btn" aria-label={text.nav.close} onClick={() => setMenuOpen(false)}>
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            <nav className="menu-nav" aria-label={text.nav.mobileNav}>
              {navLinks.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`menu-nav-link${active ? " is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            {menuAccount && (
              <>
                <hr className="menu-divider" />
                <div className="menu-account">
                  {menuAccount.email && <p className="menu-account-email">{menuAccount.email}</p>}
                  <p className="menu-account-note">
                    <LockKeyhole size={13} aria-hidden="true" />
                    <span>{menuAccount.privacyNote}</span>
                  </p>
                </div>
                {menuAccount.email && (
                  <>
                    <hr className="menu-divider" />
                    <div className="menu-actions">
                      <button
                        type="button"
                        className="button secondary compact"
                        disabled={!menuAccount.canNewChat}
                        onClick={() => {
                          setMenuOpen(false);
                          menuAccount.onNewChat();
                        }}
                      >
                        <SquarePen size={13} aria-hidden="true" />
                        <span>{menuAccount.newChatLabel}</span>
                      </button>
                      <button
                        type="button"
                        className="button secondary compact"
                        onClick={() => {
                          setMenuOpen(false);
                          menuAccount.onSignOut();
                        }}
                      >
                        <LogOut size={13} aria-hidden="true" />
                        <span>{menuAccount.signOutLabel}</span>
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <div
        ref={contourOverlayRef}
        popover="manual"
        className="contour-wave-overlay"
        aria-hidden="true"
      >
        <canvas ref={contourCanvasRef} className="contour-wave-canvas" />
      </div>
    </>
  );
}
