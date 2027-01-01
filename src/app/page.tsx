"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Check, CheckCircle2, ExternalLink, Globe2, LockKeyhole, Mic, MicOff, Volume2, VolumeX, X } from "lucide-react";
import { z } from "zod";
import { Navbar } from "../components/Navbar";
import { PreviewView, type FormResponseEntry, type LookupAccess, type LookupEntry, type SharingMode } from "../components/PreviewView";
import { SuccessView, type FormResult } from "../components/SuccessView";
import { useLanguage } from "../hooks/use-language";
import { useVoiceAssistant } from "../hooks/use-voice-assistant";
import { formSpecSchema, type FormSpec } from "../lib/form-spec";
import { isSupportedLanguage, translations } from "../lib/i18n";
import { mergeSharingEmails } from "../lib/sharing-emails";

type Message = { role: "user" | "assistant"; content: string; sources?: { title: string; url: string }[] };
type ExistingForm = { id: string; name: string; modifiedTime?: string };
type ToastItem = { id: string; message: string; tone: "error" | "info"; expanded?: boolean };

export default function Home() {
  const [language, setLanguage] = useLanguage("en");
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState<FormSpec | null>(null);
  const [preview, setPreview] = useState(false);
  const [result, setResult] = useState<FormResult | null>(null);
  const [partialLink, setPartialLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [sound, setSound] = useState(false);
  const [webSearch, setWebSearch] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);
  const [existingForms, setExistingForms] = useState<ExistingForm[]>([]);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [sharingMode, setSharingMode] = useState<SharingMode>("restricted");
  const [sharingEmails, setSharingEmails] = useState("");
  const [sharingEmailInput, setSharingEmailInput] = useState("");
  const [sharingGroupEmail, setSharingGroupEmail] = useState("");
  const [lookupAccess, setLookupAccess] = useState({ contacts: false, groups: false });
  const [contactMatches, setContactMatches] = useState<{ query: string; entries: LookupEntry[] }>({ query: "", entries: [] });
  const [contactStatus, setContactStatus] = useState<"idle" | "loading" | "error">("idle");
  const [groups, setGroups] = useState<LookupEntry[]>([]);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [groupsLoaded, setGroupsLoaded] = useState(false);
  const [groupsStatus, setGroupsStatus] = useState<"idle" | "loading" | "error">("idle");
  const [groupPageToken, setGroupPageToken] = useState<string | null>(null);
  const [linkedSheetId, setLinkedSheetId] = useState("");
  const [responses, setResponses] = useState<FormResponseEntry[]>([]);

  const [draftHistory, setDraftHistory] = useState<FormSpec[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const operationId = useRef<string | null>(null);
  const transcriptEnd = useRef<HTMLDivElement>(null);
  const viewHeading = useRef<HTMLHeadingElement>(null);
  const pushToast = useCallback((toastMessage: string, tone: "error" | "info" = "error") => {
    const id = crypto.randomUUID();
    setToasts((previous) => [...previous.slice(-3), { id, message: toastMessage, tone }]);
    window.setTimeout(() => {
      setToasts((previous) => previous.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const showError = useCallback((msg: string) => {
    pushToast(msg, "error");
  }, [pushToast]);

  const text = translations[language];
  const voice = useVoiceAssistant(
    language,
    (transcript) => setMessage((previous) => previous ? `${previous} ${transcript}` : transcript),
    (err) => showError(err.includes(" ") ? err : text.voiceError),
  );

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = sessionStorage.getItem("formhelper-draft");
        if (saved) {
          const state = JSON.parse(saved);
          const savedDraft = formSpecSchema.safeParse(state.draft);
          if (savedDraft.success) setDraft(savedDraft.data);
          if (Array.isArray(state.messages)) setMessages(state.messages.filter((entry: Message) => (entry.role === "user" || entry.role === "assistant") && typeof entry.content === "string").slice(-24));
          if (isSupportedLanguage(state.language)) setLanguage(state.language);
          if (savedDraft.success && state.preview === true) setPreview(true);
          if (typeof state.operationId === "string") operationId.current = state.operationId;
          if (state.sharingMode === "restricted" || state.sharingMode === "anyone" || state.sharingMode === "specific" || state.sharingMode === "group") setSharingMode(state.sharingMode);
          else if (state.anyoneWithLink === true) setSharingMode("anyone");
          if (typeof state.sharingEmails === "string") setSharingEmails(state.sharingEmails);
          if (typeof state.sharingEmailInput === "string") setSharingEmailInput(state.sharingEmailInput);
          if (typeof state.sharingGroupEmail === "string") setSharingGroupEmail(state.sharingGroupEmail);
          if (savedDraft.success && state.formMode === "edit" && typeof state.selectedFormId === "string" && state.selectedFormId) {
            setFormMode("edit");
            setSelectedFormId(state.selectedFormId);
            if (typeof state.linkedSheetId === "string") setLinkedSheetId(state.linkedSheetId);
          }
          sessionStorage.removeItem("formhelper-draft");
        }
      } catch {}
      const params = new URLSearchParams(window.location.search);
      if (params.get("connection") === "failed") pushToast(translations.en.connectionFailed, "error");
      if (params.has("connection")) window.history.replaceState(null, "", window.location.pathname);
    });
    fetch("/api/auth/google/session", { cache: "no-store" }).then((response) => response.json()).then((data) => {
      if (active && data.connected && typeof data.email === "string") {
        setEmail(data.email);
        setLookupAccess({ contacts: data.lookupAccess?.contacts === true, groups: data.lookupAccess?.groups === true });
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [pushToast, setLanguage]);

  useEffect(() => {
    if (!email) return;
    fetch("/api/forms/list", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => { if (Array.isArray(data.forms)) setExistingForms(data.forms); })
      .catch(() => setExistingForms([]));
  }, [email]);

  useEffect(() => {
    if (!preview || sharingMode !== "specific" || !email || !lookupAccess.contacts) return;
    const controller = new AbortController();
    const query = sharingEmailInput.trim();
    const timer = window.setTimeout(async () => {
      if (query) setContactStatus("loading");
      try {
        const response = await fetch("/api/google/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "contacts", query }), signal: controller.signal });
        if (!response.ok) throw new Error("Lookup unavailable");
        const data = await response.json();
        const entries = z.array(z.object({ name: z.string(), email: z.string().email() })).max(30).parse(data.contacts);
        if (!controller.signal.aborted) { setContactMatches({ query, entries }); setContactStatus("idle"); }
      } catch {
        if (!controller.signal.aborted) {
          setContactStatus("error");
          showError(text.lookupUnavailable);
        }
      }
    }, query ? 350 : 0);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [email, lookupAccess.contacts, preview, sharingEmailInput, sharingMode, showError, text.lookupUnavailable]);

  useEffect(() => { transcriptEnd.current?.scrollIntoView({ block: "nearest" }); }, [messages, busy]);

  useEffect(() => {
    if (preview || result) {
      viewHeading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [preview, result]);

  function toggleToastExpand(id: string) {
    setToasts((previous) => previous.map((item) => item.id === id ? { ...item, expanded: !item.expanded } : item));
  }

  function dismissToast(id: string) {
    setToasts((previous) => previous.filter((item) => item.id !== id));
  }

  async function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    const value = message.trim();
    if (!value || busy || !email) return;
    if (voice.listening) voice.toggleListening();
    voice.stopSpeaking();
    setMessage("");
    setBusy(true);
    setMessages((previous) => [...previous, { role: "user" as const, content: value }].slice(-24));
    try {
      const response = await fetch("/api/agent", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: value, language, history: messages.slice(-6).map(({ role, content }) => ({ role, content })), draft, webSearch }),
      });
      const data = await response.json();
      if (response.status === 401 || response.status === 403) {
        if (response.status === 401) setEmail(null);
        setMessages((previous) => previous.slice(0, -1));
        setMessage(value);
        const msg = response.status === 401 ? text.reconnect : (typeof data.error === "string" ? data.error : text.retry);
        showError(msg);
        return;
      }
      if (!response.ok || typeof data.reply_to_user !== "string") throw new Error("Unavailable");
      const validatedDraft = data.form_spec === null ? null : formSpecSchema.safeParse(data.form_spec);
      if (validatedDraft && !validatedDraft.success) throw new Error("Invalid form");
      if (validatedDraft?.success) setDraft(validatedDraft.data);
      const aiSuggestions = Array.isArray(data.suggestions) ? data.suggestions.filter((suggestion: unknown): suggestion is string => typeof suggestion === "string").slice(0, 4) : [];
      setSuggestions(aiSuggestions.length ? aiSuggestions : text.defaultSuggestions);
      const sources = Array.isArray(data.sources) ? data.sources.filter((source: { title?: unknown; url?: unknown }) => typeof source.title === "string" && typeof source.url === "string" && source.url.startsWith("https://")).slice(0, 6) : [];
      setMessages((previous) => [...previous, { role: "assistant" as const, content: data.reply_to_user, sources }].slice(-24));
      if (data.status === "ready_to_create" && validatedDraft?.success) {
        operationId.current = crypto.randomUUID();
        setPreview(true);
      }
      if (sound) voice.speak(data.reply_to_user);
    } catch {
      setMessages((previous) => previous.slice(0, -1));
      setMessage(value);
      showError(text.retry);
    } finally { setBusy(false); }
  }

  async function connectGoogle(access?: LookupAccess) {
    setConnecting(true);
    try {
      sessionStorage.setItem("formhelper-draft", JSON.stringify({ draft, messages, language, preview, operationId: operationId.current, sharingMode, sharingEmails, sharingEmailInput, sharingGroupEmail, formMode, selectedFormId, linkedSheetId }));
      const response = await fetch(access ? `/api/auth/google/start?access=${access}` : "/api/auth/google/start", { method: "POST" });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string" || new URL(data.url).origin !== "https://accounts.google.com") {
        throw new Error(typeof data.error === "string" ? data.error : text.connectionFailed);
      }
      window.location.assign(data.url);
    } catch (err) {
      showError(err instanceof Error && err.message ? err.message : text.connectionFailed);
      setConnecting(false);
    }
  }

  async function signOut() {
    try {
      await fetch("/api/auth/google/disconnect", { method: "POST" });
    } catch {}
    setEmail(null);
    setLookupAccess({ contacts: false, groups: false });
    setExistingForms([]);
    setSelectedFormId("");
    setGroups([]);
    setGroupsLoaded(false);
    setGroupsOpen(false);
    setContactMatches({ query: "", entries: [] });
  }

  async function createForm() {
    if (!draft || busy) return;
    const recipients = mergeSharingEmails(sharingEmails.split(","), sharingEmailInput);
    if (sharingMode === "specific" && (recipients.length === 0 || recipients.length > 50 || recipients.some((address) => !z.string().email().safeParse(address).success))) {
      showError(text.invalidEmails);
      return;
    }
    if (!email) { await connectGoogle(); return; }
    setBusy(true);
    setPartialLink("");
    operationId.current ??= crypto.randomUUID();
    try {
      const response = formMode === "edit" && selectedFormId
        ? await fetch(`/api/forms/${encodeURIComponent(selectedFormId)}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              form: draft,
              sharing: sharingMode === "specific"
                ? { mode: "specific", emails: recipients }
                : sharingMode === "group"
                  ? { mode: "group", email: sharingGroupEmail.trim() }
                  : { mode: sharingMode },
            }),
          })
        : await fetch("/api/forms/create", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              form: draft,
              operationId: operationId.current,
              sharing: sharingMode === "specific"
                ? { mode: "specific", emails: recipients }
                : sharingMode === "group"
                  ? { mode: "group", email: sharingGroupEmail.trim() }
                  : { mode: sharingMode },
            }),
          });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) {
          setEmail(null);
          showError(text.reconnect);
          return;
        }
        if (typeof data.editUrl === "string") setPartialLink(data.editUrl);
        throw new Error("Creation uncertain");
      }
      if (typeof data.editUrl !== "string") throw new Error("Invalid result");
      const responderUrl = typeof data.responderUrl === "string" ? data.responderUrl : data.editUrl.replace("/edit", "");
      setResult({ editUrl: data.editUrl, responderUrl, sharing: sharingMode === "anyone" ? "anyone_with_link" : "restricted_or_unknown" });
      setPreview(false);
      if (sound) voice.speak(text.done);
    } catch {
      showError(text.creationUncertain);
    } finally { setBusy(false); }
  }

  async function openExistingForm() {
    if (!selectedFormId || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/forms/${encodeURIComponent(selectedFormId)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error("Unavailable");
      const parsed = formSpecSchema.safeParse(data.form);
      if (!parsed.success) throw new Error("Invalid form");
      setDraft(parsed.data);
      setFormMode("edit");
      setMessages([{ role: "assistant", content: text.loadedFormPrompt }]);
      setSharingMode(data.sharing?.mode ?? "restricted");
      setSharingGroupEmail(data.sharing?.mode === "group" ? data.sharing.emailAddress ?? "" : "");
      setLinkedSheetId(typeof data.linkedSheetId === "string" ? data.linkedSheetId : "");
      setSharingEmails(Array.isArray(data.sharing?.emails) ? data.sharing.emails.join(", ") : "");
      setSharingEmailInput("");
      operationId.current = crypto.randomUUID();
      setPreview(true);
    } catch {
      showError(text.loadFormFailed);
    } finally { setBusy(false); }
  }

  function applySuggestion(suggestion: string) {
    setMessage(suggestion);
  }

  function addSharingEmails(value: string) {
    setSharingEmails((previous) => mergeSharingEmails(previous.split(","), value).join(", "));
  }

  async function loadGroups(pageToken?: string) {
    setGroupsStatus("loading");
    try {
      const response = await fetch("/api/google/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "groups", ...(pageToken ? { pageToken } : {}) }) });
      if (!response.ok) throw new Error("Lookup unavailable");
      const data = z.object({ groups: z.array(z.object({ name: z.string(), email: z.string().email() })).max(100), nextPageToken: z.string().max(2048).nullable() }).parse(await response.json());
      setGroups((previous) => pageToken ? [...previous, ...data.groups.filter((entry) => !previous.some((item) => item.email.toLowerCase() === entry.email.toLowerCase()))] : data.groups);
      setGroupPageToken(data.nextPageToken);
      setGroupsLoaded(true);
      setGroupsStatus("idle");
    } catch {
      setGroupsStatus("error");
      showError(text.lookupUnavailable);
    }
  }

  async function loadResponses() {
    if (!selectedFormId || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/forms/${encodeURIComponent(selectedFormId)}/responses`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error("Unavailable");
      setResponses(Array.isArray(data.responses) ? data.responses : []);
    } catch {
      showError(text.loadResponsesFailed);
    } finally { setBusy(false); }
  }

  async function copyLink() {
    if (!result) return;
    try { await navigator.clipboard.writeText(result.responderUrl); setCopied(true); setManualCopy(false); }
    catch { setManualCopy(true); }
  }

  function rememberDraft(nextDraft: FormSpec) {
    setDraftHistory((history) => [...history.slice(-8), draft].filter((item): item is FormSpec => Boolean(item)));
    setDraft(nextDraft);
    operationId.current = crypto.randomUUID();
  }

  function undoDraft() {
    setDraftHistory((history) => {
      const previous = history.at(-1);
      if (previous) setDraft(previous);
      return previous ? history.slice(0, -1) : history;
    });
  }

  function duplicateQuestion(index: number) {
    if (!draft) return;
    const original = draft.items[index];
    if (!original) return;
    const items = [...draft.items];
    const copy = "options" in original
      ? { ...original, title: `${original.title} (copy)`, options: [...original.options] }
      : { ...original, title: `${original.title} (copy)` };
    items.splice(index + 1, 0, copy);
    rememberDraft({ ...draft, items });
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    if (!draft) return;
    const destination = index + direction;
    if (destination < 0 || destination >= draft.items.length) return;
    const items = [...draft.items];
    [items[index], items[destination]] = [items[destination], items[index]];
    rememberDraft({ ...draft, items });
  }

  function reset() {
    voice.stopSpeaking();
    setMessages([]); setMessage(""); setDraft(null); setPreview(false); setResult(null);
    setWebSearch(false); setSharingMode("restricted"); setSharingEmails(""); setSharingEmailInput(""); setSharingGroupEmail(""); setDraftHistory([]); setSuggestions([]); setResponses([]); setLinkedSheetId(""); setFormMode("create"); setSelectedFormId(""); setCopied(false); setManualCopy(false); setPartialLink(""); operationId.current = null;
  }

  return (
    <div className="app" lang={language}>
      <Navbar
        language={language}
        onLanguageChange={setLanguage}
      />

      <main className="workspace">
        {result ? (
          <SuccessView
            result={result}
            formMode={formMode}
            copied={copied}
            manualCopy={manualCopy}
            text={text}
            viewHeading={viewHeading}
            onCopyLink={copyLink}
            onReset={reset}
          />
        ) : preview && draft ? (
          <PreviewView
            draft={draft}
            draftHistoryCount={draftHistory.length}
            formMode={formMode}
            selectedFormId={selectedFormId}
            sharingMode={sharingMode}
            sharingEmails={sharingEmails}
            sharingEmailInput={sharingEmailInput}
            sharingGroupEmail={sharingGroupEmail}
            lookupAccess={lookupAccess}
            contactMatches={contactMatches}
            contactStatus={contactStatus}
            groups={groups}
            groupsOpen={groupsOpen}
            groupsLoaded={groupsLoaded}
            groupsStatus={groupsStatus}
            groupPageToken={groupPageToken}
            linkedSheetId={linkedSheetId}
            responses={responses}
            email={email}
            busy={busy}
            connecting={connecting}
            partialLink={partialLink}
            text={text}
            viewHeading={viewHeading}
            onBack={() => setPreview(false)}
            onUndo={undoDraft}
            onMoveQuestion={moveQuestion}
            onDuplicateQuestion={duplicateQuestion}
            onRememberDraft={rememberDraft}
            onSelectSharingMode={(mode) => {
              setSharingMode(mode);
              operationId.current = crypto.randomUUID();
            }}
            onSetSharingEmails={setSharingEmails}
            onSetSharingEmailInput={setSharingEmailInput}
            onAddSharingEmails={addSharingEmails}
            onSetSharingGroupEmail={setSharingGroupEmail}
            onConnectGoogle={connectGoogle}
            onToggleGroupsOpen={() => {
              setGroupsOpen((open) => {
                const next = !open;
                if (next && !groupsLoaded) void loadGroups();
                return next;
              });
            }}
            onLoadGroups={(pageToken) => void loadGroups(pageToken)}
            onLoadResponses={() => void loadResponses()}
            onCreateForm={() => void createForm()}
          />
        ) : (
          <section className="conversation-view" aria-labelledby="conversation-title">
            <div className="intro"><div><h1 id="conversation-title">{text.title}</h1><p>{text.subtitle}</p></div><span className="privacy-note"><LockKeyhole size={15} />{email ? text.private : text.privateLoggedOut}</span></div>
            {!email && (
              <div className="auth-banner">
                <div className="auth-banner-copy">
                  <span>{text.signInPrompt}</span>
                  <p className="auth-invite-note">{text.inviteOnlyNote}</p>
                </div>
                <button type="button" className="button primary compact" disabled={connecting} onClick={() => connectGoogle()}>{connecting ? text.connecting : text.connect}</button>
              </div>
            )}
            {email && (
              <div className="chat-account-bar">
                <span className="chat-account-email" title={email}>{email}</span>
                <button type="button" className="button secondary compact" onClick={signOut}>{text.signOut}</button>
              </div>
            )}
            {email && <div className="existing-form-bar"><label htmlFor="existing-form">{text.existing}</label><div><select id="existing-form" value={selectedFormId} onChange={(event) => setSelectedFormId(event.target.value)} disabled={busy}><option value="">{text.chooseExisting}</option>{existingForms.map((form) => <option key={form.id} value={form.id}>{form.name}</option>)}</select><button type="button" className="button secondary compact" onClick={openExistingForm} disabled={!selectedFormId || busy}>{text.openExisting}</button></div></div>}
            <div className="conversation" aria-live="polite" aria-relevant="additions text">
              <div className="message-row assistant"><span className="assistant-avatar" aria-hidden="true"><Check size={17} strokeWidth={3} /></span><div className="message-bubble">{text.greeting}</div></div>
              {messages.map((entry, index) => <div className={`message-row ${entry.role}`} key={`${index}-${entry.role}`}>{entry.role === "assistant" && <span className="assistant-avatar" aria-hidden="true"><Check size={17} strokeWidth={3} /></span>}<div className="message-bubble">{entry.content}{entry.sources && entry.sources.length > 0 && <div className="message-sources"><strong>{text.sources}</strong>{entry.sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title} <ExternalLink size={14} /></a>)}</div>}</div></div>)}
              {busy && <div className="message-row assistant"><span className="assistant-avatar" aria-hidden="true"><Check size={17} strokeWidth={3} /></span><div className="message-bubble thinking">{text.thinking}</div></div>}
              <div ref={transcriptEnd} />
            </div>
            {draft && <button className="review-link" type="button" onClick={() => setPreview(true)}><CheckCircle2 size={17} />{text.previewButton}</button>}
            {email && suggestions.length > 0 && <div className="suggestion-chips" aria-label="Suggested replies">{suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => applySuggestion(suggestion)}>{suggestion}</button>)}</div>}
            <form className="composer" onSubmit={sendMessage}>
              <div className="composer-input-wrap tip-wrap" data-tooltip={!email ? text.loginToUse : undefined} title={!email ? text.loginToUse : undefined}>
                <input
                  id="message"
                  aria-label={text.type}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder={email ? text.placeholder : text.signInPrompt}
                  maxLength={4000}
                  disabled={!email || busy}
                />
              </div>
              <div className="composer-toolbar">
                <div className="composer-tools">
                  <span className="tip-wrap" data-tooltip={!email ? text.loginToUse : undefined} title={!email ? text.loginToUse : undefined}>
                    <button
                      className={`composer-pill ${voice.listening ? "is-listening" : ""}`}
                      type="button"
                      onClick={voice.toggleListening}
                      disabled={!email || !voice.available || busy || voice.transcribing}
                      aria-pressed={voice.listening}
                    >
                      {voice.listening ? <MicOff size={15} /> : <Mic size={15} />}
                      <span>{voice.listening ? text.stop : text.speak}</span>
                    </button>
                  </span>
                  <span className="tip-wrap" data-tooltip={!email ? text.loginToUse : undefined} title={!email ? text.loginToUse : undefined}>
                    <button
                      type="button"
                      className={`composer-pill ${webSearch ? "is-active" : ""}`}
                      role="switch"
                      aria-checked={webSearch}
                      aria-label={text.search}
                      disabled={!email || busy}
                      onClick={() => setWebSearch(!webSearch)}
                    >
                      <Globe2 size={15} />
                      <span>{text.search}</span>
                    </button>
                  </span>
                  <span className="tip-wrap" data-tooltip={!email ? text.loginToUse : undefined} title={!email ? text.loginToUse : undefined}>
                    <button
                      type="button"
                      className={`composer-pill ${sound ? "is-active" : ""}`}
                      role="switch"
                      aria-checked={sound}
                      aria-label={sound ? text.soundOn : text.soundOff}
                      title={!email ? text.loginToUse : sound ? text.soundOn : text.soundOff}
                      disabled={!email}
                      onClick={() => { if (sound) voice.stopSpeaking(); setSound(!sound); }}
                    >
                      {sound ? <Volume2 size={15} /> : <VolumeX size={15} />}
                      <span>{text.voiceReplies}</span>
                    </button>
                  </span>
                  {email && (voice.listening || busy || voice.transcribing || voice.speaking) && (
                    <span className="voice-status" role="status">
                      {voice.listening ? text.listening : (busy || voice.transcribing) ? text.thinking : text.speaking}
                    </span>
                  )}
                </div>
                <span className="tip-wrap" data-tooltip={!email ? text.loginToUse : undefined} title={!email ? text.loginToUse : undefined}>
                  <button
                    className="composer-send"
                    type="submit"
                    aria-label={!email ? text.loginToUse : text.send}
                    disabled={!email || !message.trim() || busy}
                  >
                    <ArrowUp size={17} />
                  </button>
                </span>
              </div>
              {!voice.available && <p className="small-notice">{text.missingMic}</p>}
              {webSearch && <p className="search-help">{text.searchHelp}</p>}
            </form>
          </section>
        )}
      </main>
      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((toast, idx) => (
            <div key={toast.id} className={`toast-item ${toast.tone}${toast.expanded ? " is-expanded" : ""}`} style={{ ["--toast-index" as string]: toasts.length - 1 - idx }}>
              <button type="button" className="toast-body" onClick={() => toggleToastExpand(toast.id)} title={toast.message}>
                <span>{toast.message}</span>
              </button>
              <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => dismissToast(toast.id)}><X size={14} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
