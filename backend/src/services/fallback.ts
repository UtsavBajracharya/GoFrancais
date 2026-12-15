// Offline fallbacks used when no AI provider is configured or a call fails.
import type { Bi } from "../types.js";
import type { ChatTurn, Evaluation, SpeakingReply } from "./ai.js";
import { translate } from "./translator.js";

const CONNECTORS = [
  "et", "mais", "donc", "car", "parce que", "puis", "ensuite", "enfin", "d'abord", "cependant", "pourtant",
  "en revanche", "par contre", "de plus", "en outre", "par ailleurs", "par conséquent", "c'est pourquoi",
  "bien que", "même si", "malgré", "alors que", "tandis que", "certes", "néanmoins", "toutefois", "en effet",
  "par exemple", "en conclusion", "pour conclure", "en somme", "à mon avis", "selon moi", "d'une part", "d'autre part",
];

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function words(text: string): string[] {
  return text.toLowerCase().match(/[a-zàâçéèêëîïôûùüÿœæ'’-]+/gi) ?? [];
}

export function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function connectorsUsed(text: string): string[] {
  const t = ` ${text.toLowerCase().replace(/[’]/g, "'")} `;
  return CONNECTORS.filter((c) => new RegExp(`[\\s,.;:!?(«]${c.replace(/'/g, "'")}[\\s,.;:!?)»]`).test(t));
}

function levelFromScore(score: number, target: string): string {
  const idx = Math.max(0, LEVELS.indexOf(target));
  const shift = score >= 85 ? 1 : score >= 60 ? 0 : score >= 35 ? -1 : -2;
  return LEVELS[Math.min(LEVELS.length - 1, Math.max(0, idx + shift))];
}

async function safeTranslate(text: string): Promise<string> {
  try {
    return (await translate(text, "fr", "en")).text;
  } catch {
    return "";
  }
}

// ───────────────────────── Writing ─────────────────────────

export async function heuristicWritingEvaluation(params: {
  text: string;
  minWords: number;
  maxWords: number;
  level: string;
}): Promise<Evaluation> {
  const { text, minWords, maxWords } = params;
  const n = countWords(text);
  const ws = words(text);
  const unique = new Set(ws).size;
  const sentences = text.split(/[.!?…]+/).filter((s) => s.trim().length > 0);
  const avgLen = sentences.length ? n / sentences.length : 0;
  const conns = connectorsUsed(text);
  const hasAccents = /[àâçéèêëîïôûùüÿœ]/i.test(text);

  let lengthPts: number;
  if (n >= minWords && n <= maxWords) lengthPts = 30;
  else if (n < minWords) lengthPts = Math.round(30 * Math.max(0, n / minWords) * 0.8);
  else lengthPts = n <= maxWords * 1.15 ? 22 : 15;

  const connectorPts = Math.min(20, conns.length * 4);
  const variety = ws.length ? unique / ws.length : 0;
  const varietyPts = Math.round(Math.min(1, variety / 0.65) * 20);
  const structurePts = Math.round(Math.min(1, avgLen / 14) * 10 + Math.min(1, sentences.length / 5) * 5);
  const mechanicsPts = (hasAccents ? 8 : 2) + (/^[A-ZÀ-Ý]/.test(text.trim()) ? 4 : 0) + (/[.!?]$/.test(text.trim()) ? 3 : 0);

  const score = Math.max(0, Math.min(100, lengthPts + connectorPts + varietyPts + structurePts + mechanicsPts));

  const strengths: string[] = [];
  const improvements: string[] = [];
  if (n >= minWords && n <= maxWords) strengths.push(`Good length: ${n} words, within the ${minWords}–${maxWords} range.`);
  else if (n < minWords) improvements.push(`Too short: ${n} words. Aim for at least ${minWords} words — short answers lose points in the exam.`);
  else improvements.push(`Too long: ${n} words. Stay under ${maxWords} words.`);
  if (conns.length >= 4) strengths.push(`Nice use of connectors (${conns.slice(0, 5).join(", ")}).`);
  else improvements.push("Use more linking words (d'abord, ensuite, cependant, par conséquent…) to connect your ideas.");
  if (variety >= 0.6) strengths.push("Varied vocabulary with little repetition.");
  else improvements.push("Try to vary your vocabulary and avoid repeating the same words.");
  if (!hasAccents) improvements.push("No accents detected — remember é, è, à, ç: they count in the real exam.");
  if (avgLen > 25) improvements.push("Some sentences are very long; split them for clarity.");
  if (strengths.length === 0) strengths.push("You completed the task — keep practising regularly!");

  return {
    score,
    exam_score_20: Math.round(score / 5),
    estimated_level: levelFromScore(score, params.level),
    summary_en:
      "Automatic feedback based on length, structure, connectors and vocabulary variety. Connect an AI provider (see README) for detailed grammar corrections.",
    strengths,
    improvements,
    corrections: [],
    corrected_text_fr: "",
    translation_en: await safeTranslate(text.slice(0, 2900)),
  };
}

// ───────────────────────── Speaking ─────────────────────────

export async function scriptedSpeakingReply(params: { history: ChatTurn[]; script: Bi[] }): Promise<SpeakingReply> {
  const userTurns = params.history.filter((t) => t.role === "user");
  const last = userTurns[userTurns.length - 1]?.fr ?? "";
  const idx = Math.min(userTurns.length - 1, params.script.length - 1);
  const line = params.script[Math.max(0, idx)];
  return {
    reply_fr: line.fr,
    reply_en: line.en,
    user_text_en: last ? await safeTranslate(last) : "",
    correction: { has_error: false, original: "", corrected: "", explanation_en: "" },
    conversation_complete: userTurns.length >= params.script.length,
  };
}

export function heuristicSpeakingEvaluation(params: { transcript: ChatTurn[]; keyPhrases: Bi[]; level: string }): Evaluation {
  const userTurns = params.transcript.filter((t) => t.role === "user").map((t) => t.fr);
  const allText = userTurns.join(" ");
  const total = countWords(allText);
  const avg = userTurns.length ? total / userTurns.length : 0;
  const unique = new Set(words(allText)).size;
  const conns = connectorsUsed(allText);
  const lower = allText.toLowerCase();
  const phrasesUsed = params.keyPhrases.filter((p) => {
    const core = p.fr.toLowerCase().replace(/[….!?]/g, "").split(/\s+/).slice(0, 3).join(" ");
    return core.length > 3 && lower.includes(core);
  });

  const turnPts = Math.min(25, userTurns.length * 5);
  const lengthPts = Math.round(Math.min(1, avg / 12) * 30);
  const varietyPts = Math.round(Math.min(1, unique / 60) * 20);
  const connPts = Math.min(15, conns.length * 3);
  const phrasePts = Math.min(10, phrasesUsed.length * 3);
  const score = Math.min(100, turnPts + lengthPts + varietyPts + connPts + phrasePts);

  const strengths: string[] = [];
  const improvements: string[] = [];
  if (userTurns.length >= 4) strengths.push(`You kept the conversation going for ${userTurns.length} turns.`);
  else improvements.push("Try to keep the conversation going longer — aim for at least 5 exchanges.");
  if (avg >= 10) strengths.push(`Good, developed answers (about ${Math.round(avg)} words per turn).`);
  else improvements.push("Your answers are short. Add details, reasons and examples (parce que…, par exemple…).");
  if (conns.length >= 3) strengths.push(`You linked ideas with connectors (${conns.slice(0, 4).join(", ")}).`);
  else improvements.push("Use connectors such as d'abord, ensuite, mais, parce que to structure what you say.");
  if (phrasesUsed.length) strengths.push(`You used ${phrasesUsed.length} of the key phrases.`);
  else improvements.push("Reuse the key phrases shown for this scenario.");

  return {
    score,
    exam_score_20: Math.round(score / 5),
    estimated_level: levelFromScore(score, params.level),
    summary_en:
      "Automatic feedback based on how much you spoke, answer length, vocabulary variety and connectors. Connect an AI provider (see README) for detailed corrections.",
    strengths,
    improvements,
    corrections: [],
    corrected_text_fr: "",
    translation_en: "",
  };
}
