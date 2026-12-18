"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useClientValue } from "./client";

// ───────────────────────── Text-to-speech ─────────────────────────

let cachedVoice: SpeechSynthesisVoice | null = null;

function pickFrenchVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  if (cachedVoice) return cachedVoice;
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("fr"));
  if (!voices.length) return null;
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang === "fr-FR" ? 4 : v.lang === "fr-CA" ? 3 : 1) +
    (/natural|neural|online/i.test(v.name) ? 4 : 0) +
    (/google/i.test(v.name) ? 2 : 0);
  cachedVoice = [...voices].sort((a, b) => score(b) - score(a))[0];
  return cachedVoice;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    pickFrenchVoice();
  };
}

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Hydration-safe check: `null` until mounted, then whether speech synthesis exists. */
export function useTtsSupported(): boolean | null {
  return useClientValue<boolean | null>(ttsSupported, null);
}

export function stopSpeaking() {
  if (ttsSupported()) window.speechSynthesis.cancel();
}

/**
 * Speak French text. Long text is split into sentences (Chrome cuts off long utterances).
 * Resolves when finished or cancelled.
 */
export function speak(text: string, opts: { rate?: number; onStart?: () => void } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!ttsSupported() || !text.trim()) return resolve();
    const synth = window.speechSynthesis;
    synth.cancel();
    const parts = text.match(/[^.!?…]+[.!?…]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
    const voice = pickFrenchVoice();
    let started = false;
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = voice?.lang ?? "fr-FR";
      if (voice) u.voice = voice;
      u.rate = opts.rate ?? 0.9;
      u.onstart = () => {
        if (!started) {
          started = true;
          opts.onStart?.();
        }
      };
      if (i === parts.length - 1) {
        u.onend = () => resolve();
        u.onerror = () => resolve();
      }
      synth.speak(u);
    });
  });
}

/** Hook that tracks whether something is currently being spoken by this component. */
export function useSpeaker(rate: number) {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const play = useCallback(
    async (id: string, text: string) => {
      if (speakingId === id) {
        stopSpeaking();
        setSpeakingId(null);
        return;
      }
      setSpeakingId(id);
      await speak(text, { rate });
      setSpeakingId((cur) => (cur === id ? null : cur));
    },
    [rate, speakingId],
  );
  useEffect(() => () => stopSpeaking(), []);
  return { speakingId, play };
}

// ───────────────────────── Speech recognition ─────────────────────────

interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface RecognitionResult {
  isFinal: boolean;
  0: RecognitionAlternative;
  length: number;
}
interface RecognitionEvent {
  resultIndex: number;
  results: { length: number; [i: number]: RecognitionResult };
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERROR_MESSAGES: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. Allow the microphone in your browser's address bar and try again.",
  "service-not-allowed": "Speech recognition is not allowed in this browser. Try Chrome or Edge.",
  "no-speech": "I didn't hear anything. Tap the microphone and speak clearly in French.",
  "audio-capture": "No microphone was found. Check that one is connected.",
  network: "Speech recognition needs an internet connection.",
};

/**
 * Browser speech recognition (Chrome, Edge, Safari). `onFinal` receives the full utterance
 * once the learner stops speaking.
 */
export function useSpeechRecognition(opts: { lang?: string; onFinal: (text: string) => void }) {
  const supported = useClientValue(() => getRecognitionCtor() !== null, false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  /** The browser or the user refused microphone access: stop offering voice input. */
  const [denied, setDenied] = useState(false);
  const recRef = useRef<Recognition | null>(null);
  const finalRef = useRef("");
  const onFinalRef = useRef(opts.onFinal);
  useEffect(() => {
    onFinalRef.current = opts.onFinal;
  }, [opts.onFinal]);

  useEffect(() => () => recRef.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    stopSpeaking();
    recRef.current?.abort();
    const rec = new Ctor();
    rec.lang = opts.lang ?? "fr-FR";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    finalRef.current = "";
    setInterim("");
    setError(null);

    rec.onresult = (e) => {
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalRef.current += r[0].transcript + " ";
        else interimText += r[0].transcript;
      }
      setInterim((finalRef.current + interimText).trim());
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") setDenied(true);
      if (e.error !== "aborted") setError(ERROR_MESSAGES[e.error] ?? `Speech recognition error: ${e.error}`);
    };
    rec.onend = () => {
      setListening(false);
      const text = finalRef.current.trim();
      setInterim("");
      if (text) onFinalRef.current(text);
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Couldn't start the microphone. Try again.");
    }
  }, [opts.lang]);

  const stop = useCallback(() => recRef.current?.stop(), []);
  const cancel = useCallback(() => {
    finalRef.current = "";
    recRef.current?.abort();
    setListening(false);
    setInterim("");
  }, []);

  return { supported, denied, listening, interim, error, start, stop, cancel, clearError: () => setError(null) };
}
