// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useVoiceAssistant } from "@/hooks/use-voice-assistant";

describe("useVoiceAssistant", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  });

  it("handles SpeechRecognition transcript and error callbacks", () => {
    const mockInstance: {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
      onerror: ((e: { error: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
      abort: () => void;
    } = {
      lang: "",
      interimResults: false,
      continuous: false,
      onresult: null,
      onerror: null,
      onend: null,
      start() {},
      stop() {
        mockInstance.onend?.();
      },
      abort() {},
    };

    const MockSpeechRecognition = function MockSpeechRecognition() {
      return mockInstance;
    };

    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = MockSpeechRecognition;
    const onTranscript = vi.fn();
    const onError = vi.fn();
    const { result } = renderHook(() => useVoiceAssistant("en", onTranscript, onError));

    expect(result.current.available).toBe(true);
    act(() => result.current.toggleListening());
    expect(result.current.listening).toBe(true);

    act(() => {
      mockInstance.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: "Create RSVP form" } }],
      });
    });
    expect(onTranscript).toHaveBeenCalledWith("Create RSVP form");

    act(() => {
      mockInstance.onerror?.({ error: "not-allowed" });
    });
    expect(onError).toHaveBeenCalledWith(
      "Microphone permission denied. Please allow microphone access in your browser and device settings.",
    );
    expect(result.current.listening).toBe(false);
  });

  it("speaks English via speechSynthesis and falls back to /api/tts for missing Hindi voice", async () => {
    const speakSpy = vi.fn();
    const cancelSpy = vi.fn();
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = class MockUtterance {
      text: string;
      lang = "";
      voice: unknown = null;
      rate = 1;
      constructor(text: string) {
        this.text = text;
      }
    };
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [{ name: "Microsoft Neerja", lang: "en-IN", localService: false }],
        speak: speakSpy,
        cancel: cancelSpy,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });

    const { result: enHook } = renderHook(() => useVoiceAssistant("en", vi.fn()));
    act(() => enHook.current.speak("First sentence. Second sentence."));
    expect(speakSpy).toHaveBeenCalledTimes(2);

    const prevFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response(new Blob(["wav"]), { status: 200 })) as unknown as typeof fetch;
    URL.createObjectURL = vi.fn(() => "blob:mock-audio");
    URL.revokeObjectURL = vi.fn();
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();

    try {
      const { result: hiHook } = renderHook(() => useVoiceAssistant("hi", vi.fn()));
      await act(async () => {
        hiHook.current.speak("नमस्ते");
      });
      expect(globalThis.fetch).toHaveBeenCalledWith("/api/tts", expect.objectContaining({ method: "POST" }));
      expect(playSpy).toHaveBeenCalled();
    } finally {
      globalThis.fetch = prevFetch;
    }
  });

  it("falls back to MediaRecorder on SpeechRecognition service-not-allowed and reports NotAllowedError clearly", async () => {
    const mockInstance: {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: ((e: unknown) => void) | null;
      onspeechend: (() => void) | null;
      onerror: ((e: { error: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
      abort: () => void;
    } = {
      lang: "",
      interimResults: false,
      continuous: false,
      onresult: null,
      onspeechend: null,
      onerror: null,
      onend: null,
      start() {},
      stop() {},
      abort() {},
    };
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = function () {
      return mockInstance;
    };

    const getUserMedia = vi.fn(async () => {
      throw new DOMException("Denied", "NotAllowedError");
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    (globalThis as unknown as { MediaRecorder: unknown }).MediaRecorder = class {};

    const onError = vi.fn();
    const { result } = renderHook(() => useVoiceAssistant("en", vi.fn(), onError));

    act(() => result.current.toggleListening());
    expect(result.current.listening).toBe(true);

    act(() => {
      mockInstance.onspeechend?.();
    });
    expect(result.current.transcribing).toBe(true);

    await act(async () => {
      mockInstance.onerror?.({ error: "service-not-allowed" });
    });

    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(onError).toHaveBeenCalledWith(
      "Microphone permission denied. Please allow microphone access in your browser and device settings.",
    );
    expect(result.current.listening).toBe(false);
  });
});
