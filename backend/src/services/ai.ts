// Claude-powered French conversation partner and evaluator.
// Credentials resolve from ANTHROPIC_API_KEY / ANTHROPIC_AUTH_TOKEN or an `ant auth login`
// profile. If none is available (or a call fails) callers fall back to scripted/heuristic logic.
import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";

let client: Anthropic | null = null;
let disabledUntil = 0;

function getClient(): Anthropic | null {
  if (!config.aiEnabled || Date.now() < disabledUntil) return null;
  if (!client) {
    try {
      client = new Anthropic();
    } catch (err) {
      console.warn("[ai] no Anthropic credentials found — using offline fallbacks.", (err as Error).message);
      disabledUntil = Date.now() + 10 * 60_000;
      return null;
    }
  }
  return client;
}

export function aiAvailable(): boolean {
  return config.aiEnabled && Date.now() >= disabledUntil;
}

/** One structured-output call. Returns null on any failure so callers can fall back. */
async function structuredCall<T>(opts: {
  system: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  schema: Record<string, unknown>;
  effort: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<T | null> {
  const c = getClient();
  if (!c) return null;
  try {
    const response = await c.beta.messages.create({
      model: config.aiModel,
      max_tokens: opts.maxTokens ?? 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      messages: opts.messages,
      output_config: {
        effort: opts.effort,
        format: { type: "json_schema", schema: opts.schema },
      },
    });
    if (response.stop_reason === "refusal") {
      console.warn("[ai] request declined:", response.stop_details?.category ?? "unknown");
      return null;
    }
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return JSON.parse(text) as T;
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      console.warn("[ai] authentication failed — disabling AI for 10 minutes:", err.message);
      disabledUntil = Date.now() + 10 * 60_000;
    } else if (err instanceof Anthropic.RateLimitError) {
      console.warn("[ai] rate limited — falling back");
    } else if (err instanceof Anthropic.APIError) {
      console.warn(`[ai] API error ${err.status}:`, err.message);
    } else if (err instanceof SyntaxError) {
      console.warn("[ai] could not parse model JSON");
    } else {
      const msg = (err as Error).message ?? String(err);
      // Missing credentials surface as a plain Error from the SDK.
      if (/api[_ ]?key|auth/i.test(msg)) disabledUntil = Date.now() + 10 * 60_000;
      console.warn("[ai] call failed:", msg);
    }
    return null;
  }
}

// ───────────────────────── Speaking partner ─────────────────────────

export interface ChatTurn {
  role: "bot" | "user";
  fr: string;
}

export interface SpeakingReply {
  reply_fr: string;
  reply_en: string;
  user_text_en: string;
  correction: { has_error: boolean; original: string; corrected: string; explanation_en: string };
  conversation_complete: boolean;
}

const speakingSchema = {
  type: "object",
  additionalProperties: false,
  required: ["reply_fr", "reply_en", "user_text_en", "correction", "conversation_complete"],
  properties: {
    reply_fr: { type: "string", description: "Your next line, in French only." },
    reply_en: { type: "string", description: "Natural English translation of reply_fr." },
    user_text_en: { type: "string", description: "English translation of the learner's last message." },
    correction: {
      type: "object",
      additionalProperties: false,
      required: ["has_error", "original", "corrected", "explanation_en"],
      properties: {
        has_error: { type: "boolean" },
        original: { type: "string", description: "The learner's erroneous phrase, or empty." },
        corrected: { type: "string", description: "The corrected French phrase, or empty." },
        explanation_en: { type: "string", description: "One short sentence in English, or empty." },
      },
    },
    conversation_complete: { type: "boolean", description: "True once the scenario goal is reached and you have said goodbye." },
  },
} as const;

export async function speakingReply(params: {
  persona: string;
  scenarioEn: string;
  goalEn: string;
  examTaskEn?: string;
  level: string;
  history: ChatTurn[];
  maxTurns: number;
}): Promise<SpeakingReply | null> {
  const userTurns = params.history.filter((t) => t.role === "user").length;
  const system = [
    "You are a French conversation partner inside GoFrançais, a French-learning app for English speakers preparing for the TCF and TEF exams.",
    `Role: ${params.persona}`,
    `Scenario (shown to the learner): ${params.scenarioEn}`,
    `Learner's goal: ${params.goalEn}`,
    params.examTaskEn ? `This simulates: ${params.examTaskEn}. Behave like the real exam interlocutor.` : "",
    `Target level: ${params.level} (CEFR). Match vocabulary and sentence length to this level.`,
    "Rules:",
    "- Stay in character and speak ONLY French in reply_fr. Keep replies to 1–3 short spoken sentences; they will be read aloud by text-to-speech, so avoid lists, emojis and markdown.",
    "- The learner's text comes from speech recognition: ignore missing punctuation, capitalisation and obvious transcription glitches. Only flag real grammar or vocabulary errors.",
    "- If the learner writes in English or seems stuck, gently help in simple French (rephrase or suggest a phrase) and keep the conversation going.",
    "- Ask one question at a time to keep the learner speaking.",
    `- The learner has spoken ${userTurns} time(s); aim to wrap up naturally around ${params.maxTurns} turns, then set conversation_complete to true after your closing line.`,
    "- correction: report at most the single most useful error in the learner's LAST message. If there is none, set has_error to false and leave the strings empty.",
  ]
    .filter(Boolean)
    .join("\n");

  // The API requires the conversation to start with a user turn.
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: "[The learner has joined. Begin.]" }];
  for (const t of params.history) {
    messages.push({ role: t.role === "bot" ? "assistant" : "user", content: t.fr || "…" });
  }
  if (messages[messages.length - 1].role !== "user") return null;

  return structuredCall<SpeakingReply>({ system, messages, schema: speakingSchema, effort: "low", maxTokens: 6000 });
}

// ───────────────────────── Evaluation ─────────────────────────

export interface Correction {
  original: string;
  corrected: string;
  explanation_en: string;
}

export interface Evaluation {
  score: number; // 0-100
  exam_score_20: number; // 0-20 (TCF/TEF-style writing/speaking scale)
  estimated_level: string;
  summary_en: string;
  strengths: string[];
  improvements: string[];
  corrections: Correction[];
  corrected_text_fr: string;
  translation_en: string;
}

const evaluationSchema = {
  type: "object",
  additionalProperties: false,
  required: ["score", "exam_score_20", "estimated_level", "summary_en", "strengths", "improvements", "corrections", "corrected_text_fr", "translation_en"],
  properties: {
    score: { type: "integer", description: "Overall 0-100" },
    exam_score_20: { type: "integer", description: "Equivalent score on a 0-20 scale" },
    estimated_level: { type: "string", enum: ["A1", "A2", "B1", "B2", "C1", "C2"] },
    summary_en: { type: "string" },
    strengths: { type: "array", items: { type: "string" } },
    improvements: { type: "array", items: { type: "string" } },
    corrections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["original", "corrected", "explanation_en"],
        properties: {
          original: { type: "string" },
          corrected: { type: "string" },
          explanation_en: { type: "string" },
        },
      },
    },
    corrected_text_fr: { type: "string" },
    translation_en: { type: "string" },
  },
} as const;

export async function evaluateWriting(params: {
  taskFr: string;
  taskEn: string;
  format: string;
  minWords: number;
  maxWords: number;
  criteria: string[];
  level: string;
  text: string;
}): Promise<Evaluation | null> {
  const system = [
    "You are an experienced, encouraging TCF/TEF Canada writing examiner. Evaluate a learner's French text and give feedback in clear, simple English.",
    "Score against the task's criteria, the word-count range, coherence, vocabulary range and grammatical accuracy, using CEFR descriptors.",
    "List up to 8 of the most important corrections, quoting the learner's exact words in `original`.",
    "`corrected_text_fr` is the full text rewritten with errors fixed but keeping the learner's ideas and level. `translation_en` is an English translation of the corrected text.",
    "Keep `strengths` and `improvements` to 2–4 concise bullet points each.",
  ].join("\n");
  const userContent = [
    `<task format="${params.format}" target_level="${params.level}" words="${params.minWords}-${params.maxWords}">`,
    `French: ${params.taskFr}`,
    `English: ${params.taskEn}`,
    `Criteria: ${params.criteria.join("; ")}`,
    "</task>",
    "<learner_text>",
    params.text,
    "</learner_text>",
  ].join("\n");
  return structuredCall<Evaluation>({
    system,
    messages: [{ role: "user", content: userContent }],
    schema: evaluationSchema,
    effort: "medium",
    maxTokens: 16000,
  });
}

export async function evaluateSpeaking(params: {
  scenarioEn: string;
  goalEn: string;
  examTaskEn?: string;
  level: string;
  transcript: ChatTurn[];
}): Promise<Evaluation | null> {
  const lines = params.transcript.map((t) => `${t.role === "bot" ? "PARTNER" : "LEARNER"}: ${t.fr}`).join("\n");
  const system = [
    "You are an encouraging TCF/TEF Canada speaking examiner. Evaluate ONLY the LEARNER's turns in a transcript produced by speech recognition (ignore punctuation and capitalisation issues).",
    "Assess task completion, interaction, fluency (length and connection of utterances), vocabulary range and grammatical accuracy. Give feedback in simple English.",
    "`corrected_text_fr` should contain the learner's turns rewritten correctly, one per line. `translation_en` is an English translation of those corrected lines.",
    "List up to 8 corrections quoting the learner's exact words.",
  ].join("\n");
  const userContent = [
    `<scenario level="${params.level}">${params.scenarioEn}\nGoal: ${params.goalEn}${params.examTaskEn ? `\nExam task: ${params.examTaskEn}` : ""}</scenario>`,
    "<transcript>",
    lines,
    "</transcript>",
  ].join("\n");
  return structuredCall<Evaluation>({
    system,
    messages: [{ role: "user", content: userContent }],
    schema: evaluationSchema,
    effort: "medium",
    maxTokens: 16000,
  });
}
