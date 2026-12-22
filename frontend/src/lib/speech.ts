"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useClientValue } from "./client";

// ───────────────────────── Text-to-speech ─────────────────────────
//
// French audio comes from Puter.js (AWS Polly's native fr-FR voice "Léa"), which sounds natural and
// pronounces French correctly. When Puter is unavailable (offline, sign-in declined, quota reached)
// we fall back to the browser's built-in speech synthesis.

type PuterVoice = { provider: string; voice: string; engine: string; language: string };
type PuterTts = (text: string, voice: PuterVoice) => Promise<HTMLAudioElement>;

/** Tried in order; the first one that works is kept for the rest of the session. */
const PUTER_VOICES: PuterVoice[] = [
  { provider: "aws-polly", voice: "Lea", engine: "generative", language: "fr-FR" },
  { provider: "aws-polly", voice: "Lea", engine: "neural", language: "fr-FR" },
];
const PUTER_MAX_CHARS = 2800; // Puter rejects text over 3000 characters
const PUTER_RETRY_MS = 2 * 60_000;
const AUDIO_CACHE_SIZE = 100;

let puterLoader: Promise<PuterTts> | null = null;
let voiceIndex = 0;
/** After Puter fails outright, use the browser voice until this time (Infinity = this session). */
let puterRetryAt = 0;
const audioCache = new Map<string, HTMLAudioElement>();

function loadPuter(): Promise<PuterTts> {
  puterLoader ??= import("@heyputer/puter.js")
    .then(({ puter }): PuterTts => (text, voice) => puter.ai.txt2speech(text, voice))
    .catch((err) => {
      puterLoader = null;
      throw err;
    });
  return puterLoader;
}

function errorCode(err: unknown): string | undefined {
  const e = err as { code?: string; error?: { code?: string } } | null;
  return e?.code ?? e?.error?.code;
}

/** Fetch (or reuse) Puter audio for one chunk of French text; `null` means use the browser voice. */
async function puterAudio(text: string): Promise<HTMLAudioElement | null> {
  if (Date.now() < puterRetryAt) return null;
  for (; voiceIndex < PUTER_VOICES.length; voiceIndex++) {
    const voice = PUTER_VOICES[voiceIndex];
    const key = `${voice.engine}|${text}`;
    const hit = audioCache.get(key);
    if (hit) {
      audioCache.delete(key);
      audioCache.set(key, hit);
      return hit;
    }
    try {
      const audio = await (await loadPuter())(text, voice);
      audioCache.set(key, audio);
      if (audioCache.size > AUDIO_CACHE_SIZE) {
        const [oldKey, old] = audioCache.entries().next().value!;
        audioCache.delete(oldKey);
        if (old.src.startsWith("blob:")) URL.revokeObjectURL(old.src);
      }
      return audio;
    } catch (err) {
      if (errorCode(err) === "auth_canceled") {
        // The learner closed the Puter sign-in: don't ask again this session.
        puterRetryAt = Infinity;
        return null;
      }
      console.warn(`[tts] Puter voice ${voice.voice}/${voice.engine} failed:`, err);
    }
  }
  voiceIndex = 0;
  puterRetryAt = Date.now() + PUTER_RETRY_MS;
  return null;
}

// Cancellation: every speak() call or stopSpeaking() starts a new generation and runs the pending
// cancel handlers, so the previous speak() promise resolves straight away.
let generation = 0;
const cancelHandlers = new Set<() => void>();

function playAudio(audio: HTMLAudioElement, rate: number, onStart?: () => void): Promise<boolean> {
  return new Promise((resolve) => {
    const done = (ok: boolean) => {
      audio.onended = audio.onerror = audio.onplaying = null;
      cancelHandlers.delete(cancel);
      resolve(ok);
    };
    const cancel = () => {
      audio.pause();
      done(true);
    };
    cancelHandlers.add(cancel);
    audio.currentTime = 0;
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    audio.onplaying = () => onStart?.();
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    audio.play().catch(() => done(false)); // e.g. autoplay blocked
  });
}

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

function browserTtsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** French audio can be played: Puter audio works in any browser, with speech synthesis as backup. */
export function ttsSupported(): boolean {
  return typeof window !== "undefined" && (typeof Audio !== "undefined" || browserTtsSupported());
}

/** Hydration-safe check: `null` until mounted, then whether French audio can be played. */
export function useTtsSupported(): boolean | null {
  return useClientValue<boolean | null>(ttsSupported, null);
}

export function stopSpeaking() {
  generation++;
  const handlers = [...cancelHandlers];
  cancelHandlers.clear();
  handlers.forEach((cancel) => cancel());
  if (browserTtsSupported()) window.speechSynthesis.cancel();
}

/** Split text at sentence boundaries into pieces of at most `max` characters. */
function chunkText(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const sentences = text.match(/[^.!?…\n]+[.!?…]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if ((current + s).length > max && current) {
      chunks.push(current.trim());
      current = "";
    }
    if (s.length > max) {
      for (let i = 0; i < s.length; i += max) chunks.push(s.slice(i, i + max));
    } else current += s;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

/**
 * Speak French text with Puter's natural French voice, falling back to the browser voice.
 * Resolves when finished or cancelled (by stopSpeaking() or another speak() call).
 */
export async function speak(text: string, opts: { rate?: number; onStart?: () => void } = {}): Promise<void> {
  stopSpeaking();
  const gen = generation;
  const clean = text.trim();
  if (typeof window === "undefined" || !clean) return;

  const rate = opts.rate ?? 0.9;
  let started = false;
  const onStart = () => {
    if (!started) {
      started = true;
      opts.onStart?.();
    }
  };

  // Settles as soon as this call is superseded, so a slow Puter request never holds up the caller.
  let release = () => {};
  const superseded = new Promise<null>((resolve) => {
    release = () => resolve(null);
    cancelHandlers.add(release);
  });

  try {
    const chunks = chunkText(clean, PUTER_MAX_CHARS);
    for (let i = 0; i < chunks.length; i++) {
      const audio = await Promise.race([puterAudio(chunks[i]), superseded]);
      if (gen !== generation) return;
      const played = audio ? await playAudio(audio, rate, onStart) : false;
      if (gen !== generation) return;
      if (!played) return await speakWithBrowser(chunks.slice(i).join(" "), { rate, onStart });
    }
  } finally {
    cancelHandlers.delete(release);
  }
}

/**
 * Browser speech synthesis. Long text is split into sentences (Chrome cuts off long utterances).
 * Resolves when finished or cancelled.
 */
function speakWithBrowser(text: string, opts: { rate: number; onStart: () => void }): Promise<void> {
  return new Promise((resolve) => {
    if (!browserTtsSupported() || !text.trim()) return resolve();
    const synth = window.speechSynthesis;
    synth.cancel();
    const parts = text.match(/[^.!?…]+[.!?…]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
    const voice = pickFrenchVoice();
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = voice?.lang ?? "fr-FR";
      if (voice) u.voice = voice;
      u.rate = opts.rate;
      u.onstart = opts.onStart;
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
