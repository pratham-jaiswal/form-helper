"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Check, CheckCircle2, ChevronDown, ExternalLink, FolderOpen, Globe2, Loader2, LockKeyhole, LogOut, Mic, Square, SquarePen, Volume2, VolumeX, X } from "lucide-react";
import { z } from "zod";
import { Navbar } from "../components/Navbar";
import { PreviewView, type FormResponseEntry, type LookupAccess, type LookupEntry, type SharingMode } from "../components/PreviewView";
import { SuccessView, type FormResult } from "../components/SuccessView";
import { useLanguage } from "../hooks/use-language";
import { useVoiceAssistant } from "../hooks/use-voice-assistant";
import { formSpecSchema, type FormSpec } from "../lib/form-spec";
import { isSupportedLanguage, translations } from "../lib/i18n";
import { isWorkspaceEmail, mergeSharingEmails } from "../lib/sharing-emails";

type Message = { role: "user" | "assistant"; content: string; sources?: { title: string; url: string }[] };
type ExistingForm = { id: string; name: string; modifiedTime?: string };
type ToastItem = { id: string; message: string; tone: "error" | "info"; expanded?: boolean };

function createClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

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
  const [existingOpen, setExistingOpen] = useState(false);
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
  const [conversationSummary, setConversationSummary] = useState<string | null>(null);
  const [compactedCount, setCompactedCount] = useState(0);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [demoIndex, setDemoIndex] = useState(0);
  const [demoPreview, setDemoPreview] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const operationId = useRef<string | null>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const transcriptEnd = useRef<HTMLDivElement>(null);
  const viewHeading = useRef<HTMLHeadingElement>(null);
  const newChatButtonRef = useRef<HTMLButtonElement>(null);
  const clearModalRef = useRef<HTMLDivElement>(null);
  const wasClearOpenRef = useRef(false);
  const pushToast = useCallback((toastMessage: string, tone: "error" | "info" = "error") => {
    const id = createClientId();
    setToasts((previous) => [...previous.slice(-3), { id, message: toastMessage, tone }]);
    if (tone === "info") {
      window.setTimeout(() => {
        setToasts((previous) => previous.filter((item) => item.id !== id));
      }, 4500);
    }
  }, []);

  const showError = useCallback((msg: string) => {
    pushToast(msg, "error");
  }, [pushToast]);

  const text = translations[language];
  const demo = text.loggedOutDemos[demoIndex] ?? text.loggedOutDemos[0];

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setDemoIndex(Math.floor(Math.random() * text.loggedOutDemos.length));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [text.loggedOutDemos.length]);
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
          if (typeof state.message === "string") setMessage(state.message);
          if (Array.isArray(state.messages)) setMessages(state.messages.filter((entry: Message) => (entry.role === "user" || entry.role === "assistant") && typeof entry.content === "string").slice(-24));
          if (typeof state.conversationSummary === "string") setConversationSummary(state.conversationSummary);
          if (typeof state.compactedCount === "number" && state.compactedCount >= 0) setCompactedCount(state.compactedCount);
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

  const refreshExistingForms = useCallback(() => {
    if (!email) return;
    fetch("/api/forms/list", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => { if (Array.isArray(data.forms)) setExistingForms(data.forms); })
      .catch(() => setExistingForms([]));
  }, [email]);

  useEffect(() => {
    refreshExistingForms();
  }, [refreshExistingForms]);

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

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    if (!message) {
      el.style.height = "28px";
      el.style.overflowY = "hidden";
      return;
    }
    el.style.height = "28px";
    const nextHeight = Math.min(el.scrollHeight, 70);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 70 ? "auto" : "hidden";
  }, [message]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const vv = window.visualViewport;
    if (!vv) return;
    const updateViewport = () => {
      const keyboardOpen = window.innerHeight - vv.height > 120;
      document.documentElement.classList.toggle("keyboard-open", keyboardOpen);
      document.documentElement.style.setProperty("--visual-viewport-height", `${vv.height}px`);
    };
    updateViewport();
    vv.addEventListener("resize", updateViewport);
    return () => {
      vv.removeEventListener("resize", updateViewport);
      document.documentElement.classList.remove("keyboard-open");
      document.documentElement.style.removeProperty("--visual-viewport-height");
    };
  }, []);

  useEffect(() => {
    const el = conversationRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, busy, suggestions, draft]);

  useEffect(() => {
    if (confirmClearOpen) {
      wasClearOpenRef.current = true;
      const cancelButton = clearModalRef.current?.querySelector<HTMLButtonElement>("button");
      cancelButton?.focus();

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setConfirmClearOpen(false);
          return;
        }
        if (event.key === "Tab" && clearModalRef.current) {
          const focusables = Array.from(
            clearModalRef.current.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          );
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey) {
            if (document.activeElement === first || !clearModalRef.current.contains(document.activeElement)) {
              event.preventDefault();
              last.focus();
            }
          } else if (document.activeElement === last || !clearModalRef.current.contains(document.activeElement)) {
            event.preventDefault();
            first.focus();
          }
        }
      };
      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    }

    if (wasClearOpenRef.current) {
      wasClearOpenRef.current = false;
      if (newChatButtonRef.current && !newChatButtonRef.current.disabled) {
        newChatButtonRef.current.focus();
      }
    }
  }, [confirmClearOpen]);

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
    const uncompactedHistory = messages.slice(compactedCount).slice(-24).map(({ role, content }) => ({ role, content }));
    setMessage("");
    setBusy(true);
    setSuggestions([]);
    setMessages((previous) => [...previous, { role: "user" as const, content: value }].slice(-24));
    try {
      const response = await fetch("/api/agent", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: value,
          language,
          history: uncompactedHistory,
          ...(conversationSummary ? { summary: conversationSummary } : {}),
          draft,
          webSearch,
          sharing: {
            mode: sharingMode,
            emails: mergeSharingEmails([], sharingEmails),
            group: sharingGroupEmail || null,
          },
        }),
      });
      const data = await response.json();
      if (response.status === 401 || response.status === 403 || response.status === 409) {
        if (response.status === 401) setEmail(null);
        setMessages((previous) => previous.slice(0, -1));
        setMessage(value);
        const msg = response.status === 401
          ? text.reconnect
          : response.status === 409 && data.code === "device_in_use"
            ? text.deviceInUse
            : (typeof data.error === "string" ? data.error : text.retry);
        showError(msg);
        return;
      }
      if (!response.ok || typeof data.reply_to_user !== "string") throw new Error("Unavailable");
      const validatedDraft = data.form_spec === null ? null : formSpecSchema.safeParse(data.form_spec);
      if (validatedDraft && !validatedDraft.success) throw new Error("Invalid form");
      if (validatedDraft?.success) setDraft(validatedDraft.data);
      if (data.sharing && typeof data.sharing === "object") {
        const workspaceAccount = isWorkspaceEmail(email);
        const mode = data.sharing.mode;
        if (mode === "group" && !workspaceAccount) {
          // Discard group sharing on personal accounts.
        } else if (mode === "restricted" || mode === "anyone" || mode === "specific" || mode === "group") {
          setSharingMode(mode);
          if (mode === "specific" && Array.isArray(data.sharing.recipients)) {
            const recipients = data.sharing.recipients.filter((recipient: unknown): recipient is string => typeof recipient === "string");
            if (recipients.length > 0) {
              setSharingEmails(mergeSharingEmails([], recipients.join(", ")).join(", "));
            }
          }
          if (mode === "group" && typeof data.sharing.group === "string" && data.sharing.group.trim()) {
            setSharingGroupEmail(data.sharing.group.trim());
          }
        }
      }
      const aiSuggestions = Array.isArray(data.suggestions) ? data.suggestions.filter((suggestion: unknown): suggestion is string => typeof suggestion === "string").slice(0, 4) : [];
      setSuggestions(aiSuggestions.length ? aiSuggestions : text.defaultSuggestions);
      const sources = Array.isArray(data.sources) ? data.sources.filter((source: { title?: unknown; url?: unknown }) => typeof source.title === "string" && typeof source.url === "string" && source.url.startsWith("https://")).slice(0, 6) : [];
      if (typeof data.summary === "string" && data.summary.trim()) {
        setConversationSummary(data.summary.trim());
        setCompactedCount(Math.max(0, messages.length - 6));
      }
      setMessages((previous) => [...previous, { role: "assistant" as const, content: data.reply_to_user, sources }].slice(-24));
      if (data.status === "ready_to_create" && validatedDraft?.success) {
        operationId.current = createClientId();
        setPreview(true);
      }
      if (sound) voice.speak(data.reply_to_user);
    } catch {
      setMessages((previous) => previous.slice(0, -1));
      setMessage(value);
      showError(text.retry);
    } finally { setBusy(false); }
  }

  async function connectGoogle(access?: LookupAccess, starterPrompt?: string) {
    setConnecting(true);
    try {
      const nextMessage = typeof starterPrompt === "string" ? starterPrompt : message;
      sessionStorage.setItem("formhelper-draft", JSON.stringify({ draft, messages, message: nextMessage, conversationSummary, compactedCount, language, preview, operationId: operationId.current, sharingMode, sharingEmails, sharingEmailInput, sharingGroupEmail, formMode, selectedFormId, linkedSheetId }));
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
    try {
      sessionStorage.removeItem("formhelper-draft");
    } catch {}
    setEmail(null);
    setLookupAccess({ contacts: false, groups: false });
    setExistingForms([]);
    setGroups([]);
    setGroupsLoaded(false);
    setGroupsOpen(false);
    setGroupsStatus("idle");
    setGroupPageToken(null);
    setContactMatches({ query: "", entries: [] });
    setContactStatus("idle");
    setSound(false);
    reset(false);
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
    operationId.current ??= createClientId();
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
        throw new Error(typeof data.error === "string" ? data.error : "Save failed");
      }
      if (typeof data.editUrl !== "string") throw new Error("Invalid result");
      const responderUrl = typeof data.responderUrl === "string" ? data.responderUrl : data.editUrl.replace("/edit", "");
      setResult({ editUrl: data.editUrl, responderUrl, sharing: sharingMode === "anyone" ? "anyone_with_link" : "restricted_or_unknown" });
      setPreview(false);
      if (sound) voice.speak(text.done);
    } catch (err) {
      if (formMode === "edit") {
        showError(err instanceof Error && err.message && err.message !== "Invalid result" ? err.message : text.retry);
      } else {
        const messageText = err instanceof Error ? err.message : "";
        const isUncertainFailure =
          err instanceof TypeError ||
          messageText === "Invalid result" ||
          /timeout|network|fetch|50\d|unavailable/i.test(messageText);
        showError(isUncertainFailure ? text.creationUncertain : (messageText || text.retry));
      }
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
      operationId.current = createClientId();
      setExistingOpen(false);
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

  async function copyLink() {
    if (!result) return;
    try { await navigator.clipboard.writeText(result.responderUrl); setCopied(true); setManualCopy(false); }
    catch { setManualCopy(true); }
  }

  function rememberDraft(nextDraft: FormSpec) {
    setDraftHistory((history) => [...history.slice(-8), draft].filter((item): item is FormSpec => Boolean(item)));
    setDraft(nextDraft);
    operationId.current = createClientId();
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

  function deleteQuestion(index: number) {
    if (!draft || draft.items.length <= 1) return;
    if (index < 0 || index >= draft.items.length) return;
    const items = draft.items.filter((_, itemIndex) => itemIndex !== index);
    rememberDraft({ ...draft, items });
  }

  function updateQuestion(index: number, patch: { title?: string; required?: boolean; options?: string[] }) {
    if (!draft) return;
    const target = draft.items[index];
    if (!target) return;
    const items = draft.items.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      if ("options" in item) {
        return {
          ...item,
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.required !== undefined ? { required: patch.required } : {}),
          ...(patch.options !== undefined ? { options: patch.options } : {}),
        };
      }
      return {
        ...item,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.required !== undefined ? { required: patch.required } : {}),
      };
    });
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

  function reset(refreshForms: unknown = true) {
    voice.stopSpeaking();
    setConfirmClearOpen(false);
    setExistingOpen(false);
    setMessages([]); setMessage(""); setDraft(null); setPreview(false); setResult(null);
    setWebSearch(false); setSharingMode("restricted"); setSharingEmails(""); setSharingEmailInput(""); setSharingGroupEmail(""); setDraftHistory([]); setConversationSummary(null); setCompactedCount(0); setSuggestions([]); setResponses([]); setLinkedSheetId(""); setFormMode("create"); setSelectedFormId(""); setCopied(false); setManualCopy(false); setPartialLink(""); operationId.current = null;
    if (refreshForms !== false) refreshExistingForms();
  }

  return (
    <div className="app" lang={language}>
      <Navbar
        language={language}
        onLanguageChange={setLanguage}
        menuAccount={{
          email,
          privacyNote: email ? text.private : text.privateLoggedOut,
          canNewChat: !busy && (messages.length > 0 || draft !== null),
          onNewChat: () => setConfirmClearOpen(true),
          onSignOut: signOut,
          newChatLabel: text.newChat,
          signOutLabel: text.signOut,
        }}
      />

      <main className="workspace">
        {result ? (
          <SuccessView
            result={result}
            formMode={formMode}
            sharingMode={sharingMode}
            copied={copied}
            manualCopy={manualCopy}
            text={text}
            viewHeading={viewHeading}
            onCopyLink={copyLink}
            onReset={reset}
          />
        ) : preview && (email ? draft : demoPreview ? demo?.draft : null) ? (
          <PreviewView
            draft={(email ? draft : demo?.draft)!}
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
            onBack={() => { setPreview(false); setDemoPreview(false); }}
            onUndo={undoDraft}
            onMoveQuestion={moveQuestion}
            onDuplicateQuestion={duplicateQuestion}
            onDeleteQuestion={deleteQuestion}
            onUpdateQuestion={updateQuestion}
            onRememberDraft={rememberDraft}
            onSelectSharingMode={(mode) => {
              setSharingMode(mode);
              operationId.current = createClientId();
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
            onCreateForm={() => void createForm()}
          />
        ) : (
          <section className="conversation-view" aria-label={text.title}>
            <h1 className="sr-only">{text.title}</h1>
            {!email && (
              <div className="auth-banner">
                <div className="auth-banner-copy">
                  <span className="auth-privacy-line"><LockKeyhole size={15} aria-hidden="true" />{text.privateLoggedOut}</span>
                  <p className="auth-invite-note">{text.inviteOnlyNote}</p>
                </div>
                <button type="button" className="button primary compact" disabled={connecting} onClick={() => connectGoogle()}>{connecting ? text.connecting : text.connect}</button>
              </div>
            )}
            {email && (
              <div className="chat-account-bar">
                <div className="chat-account-top">
                  <span className="chat-account-email" title={email}>{email}</span>
                  <div className="chat-account-actions">
                    <button
                      ref={newChatButtonRef}
                      type="button"
                      className="button secondary compact"
                      onClick={() => setConfirmClearOpen(true)}
                      disabled={busy || (messages.length === 0 && draft === null)}
                      aria-label={text.newChat}
                      title={text.newChat}
                    >
                      <SquarePen size={15} aria-hidden="true" />
                      <span className="pill-label-full">{text.newChat}</span>
                    </button>
                    <button type="button" className="button secondary compact" onClick={signOut} aria-label={text.signOut} title={text.signOut}>
                      <LogOut size={15} aria-hidden="true" />
                      <span className="pill-label-full">{text.signOut}</span>
                    </button>
                  </div>
                </div>
                <span className="chat-account-note"><LockKeyhole size={14} aria-hidden="true" />{text.private}</span>
              </div>
            )}
            {email && (
              <div className="existing-form-accordion">
                <button
                  type="button"
                  className={`existing-form-toggle${existingOpen ? " is-open" : ""}`}
                  aria-expanded={existingOpen}
                  onClick={() => setExistingOpen((open) => !open)}
                >
                  <span>{text.existing}</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
                {existingOpen && (
                  <div className="existing-form-panel">
                    <select id="existing-form" aria-label={text.existing} value={selectedFormId} onChange={(event) => setSelectedFormId(event.target.value)} disabled={busy}>
                      <option value="">{text.chooseExisting}</option>
                      {existingForms.map((form) => <option key={form.id} value={form.id}>{form.name}</option>)}
                    </select>
                    <button type="button" className="button secondary compact" onClick={openExistingForm} disabled={!selectedFormId || busy} aria-label={text.openExisting} title={text.openExisting}>
                      <FolderOpen size={15} aria-hidden="true" />
                      <span className="pill-label-full">{text.openExisting}</span>
                      <span className="pill-label-short">{text.openExistingShort}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
            <div className="conversation" ref={conversationRef} role="log" aria-live="polite" aria-relevant="additions text">
              <div className="message-row assistant"><span className="assistant-avatar" aria-hidden="true"><Check size={17} strokeWidth={3} /></span><div className="message-bubble">{text.greeting}</div></div>
              {!email && demo && (
                <>
                  <div className="message-row user"><div className="message-bubble">{demo.userPrompt}</div></div>
                  <div className="message-row assistant"><span className="assistant-avatar" aria-hidden="true"><Check size={17} strokeWidth={3} /></span><div className="message-bubble">{demo.assistantReply}</div></div>
                  <button className="review-link" type="button" onClick={() => { setDemoPreview(true); setPreview(true); }}><CheckCircle2 size={17} aria-hidden="true" />{text.previewButton}</button>
                </>
              )}
              {messages.map((entry, index) => <div className={`message-row ${entry.role}`} key={`${index}-${entry.role}`}>{entry.role === "assistant" && <span className="assistant-avatar" aria-hidden="true"><Check size={17} strokeWidth={3} /></span>}<div className="message-bubble">{entry.content}{entry.sources && entry.sources.length > 0 && <div className="message-sources"><strong>{text.sources}</strong>{entry.sources.map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title} <ExternalLink size={14} aria-hidden="true" /></a>)}</div>}</div></div>)}
              {email && !busy && suggestions.length > 0 && <div className="suggestion-chips" aria-label={text.suggestedReplies}>{suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => applySuggestion(suggestion)}>{suggestion}</button>)}</div>}
              {busy && <div className="message-row assistant"><span className="assistant-avatar" aria-hidden="true"><Check size={17} strokeWidth={3} /></span><div className="message-bubble thinking">{text.thinking}</div></div>}
              {email && draft && <button className="review-link" type="button" onClick={() => setPreview(true)}><CheckCircle2 size={17} aria-hidden="true" />{text.previewButton}</button>}
              <div ref={transcriptEnd} />
            </div>
            <div className="composer-dock">
              <form className="composer" onSubmit={sendMessage}>
                <div className="composer-input-row">
                  <div className="composer-input-wrap tip-wrap" data-tooltip={!email ? text.loginToUse : undefined} title={!email ? text.loginToUse : undefined}>
                    <textarea
                      ref={textareaRef}
                      id="message"
                      rows={1}
                      aria-label={text.type}
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      placeholder={email ? text.placeholder : text.signInPrompt}
                      maxLength={4000}
                      disabled={!email || busy}
                    />
                  </div>
                  <span className="tip-wrap" data-tooltip={!email ? text.loginToUse : undefined} title={!email ? text.loginToUse : undefined}>
                    <button
                      className="composer-send"
                      type="submit"
                      aria-label={!email ? text.loginToUse : text.send}
                      disabled={!email || !message.trim() || busy}
                    >
                      <ArrowUp size={15} aria-hidden="true" />
                    </button>
                  </span>
                </div>
                <div className="composer-toolbar">
                  <div className="composer-tools">
                    <span className="tip-wrap" data-tooltip={!email ? text.loginToUse : undefined} title={!email ? text.loginToUse : undefined}>
                      <button
                        className={`composer-pill ${voice.listening || voice.transcribing ? "is-listening" : ""}`}
                        type="button"
                        onClick={voice.toggleListening}
                        disabled={!email || !voice.available || busy || voice.transcribing}
                        aria-pressed={voice.listening}
                        aria-label={voice.transcribing ? text.processing : voice.listening ? text.stop : text.speak}
                      >
                        {voice.transcribing ? (
                          <Loader2 size={14} className="spin" aria-hidden="true" />
                        ) : voice.listening ? (
                          <Square size={12} fill="currentColor" aria-hidden="true" />
                        ) : (
                          <Mic size={15} aria-hidden="true" />
                        )}
                        <span className="pill-label-full">{voice.transcribing ? text.processing : voice.listening ? text.listening : text.speak}</span>
                        <span className="pill-label-short">{voice.transcribing ? text.processing : voice.listening ? text.listening : text.speakShort}</span>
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
                        <Globe2 size={15} aria-hidden="true" />
                        <span className="pill-label-full">{text.search}</span>
                        <span className="pill-label-short">{text.searchShort}</span>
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
                        {sound ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
                        <span className="pill-label-full">{text.voiceReplies}</span>
                        <span className="pill-label-short">{text.voiceRepliesShort}</span>
                      </button>
                    </span>
                  </div>
                </div>
                {!voice.available && <p className="small-notice">{text.missingMic}</p>}
              </form>
            </div>
          </section>
        )}
      </main>
      {confirmClearOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmClearOpen(false);
          }}
        >
          <div ref={clearModalRef} className="modal-card" role="dialog" aria-modal="true" aria-labelledby="clear-chat-title">
            <h2 id="clear-chat-title">{text.newChat}</h2>
            <p>{text.clearChatPrompt}</p>
            <div className="modal-actions">
              <button type="button" className="button secondary compact" onClick={() => setConfirmClearOpen(false)}>{text.cancel}</button>
              <button type="button" className="button primary compact" onClick={reset}>{text.clearChatConfirm}</button>
            </div>
          </div>
        </div>
      )}
      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((toast, idx) => (
            <div key={toast.id} role={toast.tone === "error" ? "alert" : "status"} className={`toast-item ${toast.tone}${toast.expanded ? " is-expanded" : ""}`} style={{ ["--toast-index" as string]: toasts.length - 1 - idx }}>
              <button type="button" className="toast-body" onClick={() => toggleToastExpand(toast.id)} title={toast.message}>
                <span>{toast.message}</span>
              </button>
              <button type="button" className="toast-close" aria-label={text.dismiss} onClick={() => dismissToast(toast.id)}><X size={14} aria-hidden="true" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
