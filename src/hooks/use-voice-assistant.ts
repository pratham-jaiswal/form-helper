"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getLanguageMeta, type Language } from "../lib/i18n";
import { pickBestVoice, splitSpeechChunks } from "../lib/speech";

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const browser = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

function hasMediaRecorder(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
}

const subscribeAvailability = () => () => {};
const browserAvailability = () => Boolean(recognitionConstructor()) || hasMediaRecorder();
const serverAvailability = () => true;

export function useVoiceAssistant(language: Language, onTranscript: (text: string) => void, onError?: (error: string) => void) {
  const recognition = useRef<Recognition | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const onErrorRef = useRef(onError);
  const available = useSyncExternalStore(subscribeAvailability, browserAvailability, serverAvailability);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  function reportVoiceError(err: string) {
    onErrorRef.current?.(err);
  }

  useEffect(() => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    const loadVoices = () => {
      if (synth) voicesRef.current = synth.getVoices();
    };
    loadVoices();
    synth?.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      synth?.removeEventListener?.("voiceschanged", loadVoices);
      recognition.current?.abort();
      if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      synth?.cancel();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  function stopSpeaking() {
    window.speechSynthesis?.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setSpeaking(false);
  }

  async function toggleMediaRecorder() {
    if (listening && recorder.current) {
      recorder.current.stop();
      return;
    }
    try {
      stopSpeaking();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      recorder.current = mediaRecorder;
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      mediaRecorder.onstop = async () => {
        setListening(false);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorder.current = null;
        const blob = new Blob(chunksRef.current, { type: mediaRecorder.mimeType || "audio/webm" });
        chunksRef.current = [];
        if (blob.size === 0) return;
        setTranscribing(true);
        try {
          const formData = new FormData();
          formData.append("audio", blob, "speech.webm");
          formData.append("language", language);
          const response = await fetch("/api/stt", { method: "POST", body: formData });
          const data = (await response.json()) as { text?: unknown; error?: unknown };
          if (!response.ok) {
            reportVoiceError(typeof data.error === "string" ? data.error : "unavailable");
            return;
          }
          if (typeof data.text === "string" && data.text.trim()) {
            onTranscript(data.text.trim());
          }
        } catch {
          reportVoiceError("unavailable");
        } finally {
          setTranscribing(false);
        }
      };
      mediaRecorder.start();
      setListening(true);
    } catch {
      reportVoiceError("unavailable");
      setListening(false);
    }
  }

  function toggleListening() {
    const Constructor = recognitionConstructor();
    if (!Constructor) {
      if (hasMediaRecorder()) void toggleMediaRecorder();
      return;
    }
    if (listening) {
      recognition.current?.stop();
      return;
    }
    stopSpeaking();
    const instance = new Constructor();
    recognition.current = instance;
    instance.lang = getLanguageMeta(language).speechLocale;
    instance.continuous = false;
    instance.interimResults = false;
    instance.onresult = (event) => {
      let text = "";
      for (let index = event.resultIndex; index < event.results.length; index++) {
        if (event.results[index].isFinal) text += event.results[index][0].transcript;
      }
      if (text.trim()) onTranscript(text.trim());
    };
    instance.onerror = (event) => {
      if (event.error !== "aborted") reportVoiceError(event.error);
      setListening(false);
    };
    instance.onend = () => { setListening(false); recognition.current = null; };
    try {
      instance.start();
      setListening(true);
    } catch {
      reportVoiceError("unavailable");
    }
  }

  async function speakCloudFallback(text: string) {
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 1000), language }),
      });
      if (!response.ok) {
        setSpeaking(false);
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onplay = () => setSpeaking(true);
      audio.onended = audio.onerror = () => stopSpeaking();
      await audio.play();
    } catch {
      setSpeaking(false);
    }
  }

  function speak(text: string) {
    stopSpeaking();
    const trimmed = text.trim();
    if (!trimmed) return;

    if (!("speechSynthesis" in window)) {
      void speakCloudFallback(trimmed);
      return;
    }

    const locale = getLanguageMeta(language).speechLocale;
    const voices = voicesRef.current.length ? voicesRef.current : window.speechSynthesis.getVoices();
    const voice = pickBestVoice(voices, language, locale);

    if (language !== "en" && !voice) {
      void speakCloudFallback(trimmed);
      return;
    }

    const chunks = splitSpeechChunks(trimmed);
    chunks.forEach((chunk, index) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = locale;
      if (voice) utterance.voice = voice;
      utterance.rate = 0.94;
      if (index === 0) utterance.onstart = () => setSpeaking(true);
      if (index === chunks.length - 1) {
        utterance.onend = utterance.onerror = () => setSpeaking(false);
      }
      window.speechSynthesis.speak(utterance);
    });
  }

  return { available, listening, transcribing, speaking, toggleListening, speak, stopSpeaking };
}
