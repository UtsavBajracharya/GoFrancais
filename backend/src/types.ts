// Content shapes stored as JSONB. Every French string is paired with its English translation.

export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** A French string with its English translation. */
export interface Bi {
  fr: string;
  en: string;
}

export interface Question {
  id: string;
  type: "mcq" | "truefalse" | "fill";
  prompt_fr: string;
  prompt_en: string;
  /** mcq / truefalse options */
  options?: Bi[];
  /** option index for mcq/truefalse; accepted answers (case/accent-insensitive) for fill */
  answer: number | string[];
  explanation_en: string;
}

export type LessonSection =
  | { type: "text"; heading: string; body_en: string; examples?: Bi[] }
  | { type: "table"; heading: string; columns: string[]; rows: string[][]; note_en?: string }
  | { type: "tip"; body_en: string }
  | { type: "dialogue"; heading: string; lines: (Bi & { speaker: string })[] };

export interface VocabItem {
  fr: string;
  en: string;
  pos?: string;
  example_fr?: string;
  example_en?: string;
}

export interface LessonContent {
  intro_en: string;
  sections: LessonSection[];
  vocabulary: VocabItem[];
  practice: Question[];
}

export interface ReadingContent {
  context_en: string;
  /** The passage split into sentences so every sentence has its own translation. */
  passage: Bi[];
  questions: Question[];
}

export interface ListeningComprehensionContent {
  context_en: string;
  script: (Bi & { speaker?: string })[];
  questions: Question[];
}

export interface ListeningDictationContent {
  context_en: string;
  sentences: Bi[];
}

export interface WritingContent {
  task_fr: string;
  task_en: string;
  format_en: string;
  min_words: number;
  max_words: number;
  criteria_en: string[];
  tips_en: string[];
  useful_phrases: Bi[];
  model_answer: Bi[];
}

export interface SpeakingConversationContent {
  scenario_fr: string;
  scenario_en: string;
  bot_name: string;
  /** English description of who the bot plays — used in the AI system prompt. */
  bot_persona: string;
  user_role_en: string;
  goal_en: string;
  exam_task_en?: string;
  opening: Bi;
  key_phrases: Bi[];
  /** Fallback bot turns used when no AI provider is available. */
  script: Bi[];
  max_turns: number;
}

export interface SpeakingPronunciationContent {
  context_en: string;
  sentences: (Bi & { tip_en?: string })[];
}

export interface SeedCourse {
  slug: string;
  title: string;
  title_fr: string;
  description: string;
  level: string;
  category: "general" | "tcf" | "tef";
  color: string;
  lessons: SeedLesson[];
}

export interface SeedLesson {
  slug: string;
  title: string;
  title_fr: string;
  summary: string;
  duration_min: number;
  content: LessonContent;
}

export interface SeedExercise {
  slug: string;
  module: "reading" | "writing" | "listening" | "speaking";
  kind: "comprehension" | "dictation" | "task" | "conversation" | "pronunciation";
  title: string;
  title_fr: string;
  description: string;
  level: Level;
  exam: "general" | "TCF" | "TEF";
  duration_min: number;
  content:
    | ReadingContent
    | ListeningComprehensionContent
    | ListeningDictationContent
    | WritingContent
    | SpeakingConversationContent
    | SpeakingPronunciationContent;
}

export interface SeedQuiz {
  slug: string;
  title: string;
  title_fr: string;
  description: string;
  level: string;
  category: "grammar" | "vocabulary" | "exam";
  exam: "general" | "TCF" | "TEF";
  time_limit_sec: number | null;
  questions: Question[];
}

export interface SeedResource {
  slug: string;
  title: string;
  title_fr: string;
  description: string;
  category: "grammar" | "vocabulary" | "pronunciation" | "exam-guide" | "culture";
  level: string;
  read_min: number;
  body: string;
}
