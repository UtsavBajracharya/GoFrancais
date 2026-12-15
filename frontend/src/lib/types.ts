// Mirrors backend/src/types.ts and API response shapes.

export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
export type Module = "reading" | "listening" | "writing" | "speaking";

export interface Bi {
  fr: string;
  en: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  level: Level;
  target_exam: "TCF" | "TEF" | "none";
  target_level: Level;
  exam_date: string | null;
  native_language: string;
  daily_goal_minutes: number;
  bio: string;
  show_translations: boolean;
  speech_rate: number;
  streak: number;
  last_active_date: string | null;
  created_at: string;
}

/** Question as sent to the client during an attempt (answers stripped for quizzes/exercises). */
export interface PublicQuestion {
  id: string;
  type: "mcq" | "truefalse" | "fill";
  prompt_fr: string;
  prompt_en: string;
  options?: Bi[];
}

export interface Question extends PublicQuestion {
  answer: number | string[];
  explanation_en: string;
}

export interface GradedQuestion {
  id: string;
  correct: boolean;
  given: number | string | null;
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

export interface CourseSummary {
  id: number;
  slug: string;
  title: string;
  title_fr: string;
  description: string;
  level: string;
  category: "general" | "tcf" | "tef";
  color: string;
  lesson_count: number;
  total_minutes: number;
  completed_count: number;
}

export interface LessonSummary {
  id: number;
  slug: string;
  title: string;
  title_fr: string;
  summary: string;
  duration_min: number;
  completed: boolean;
  best_score: number | null;
}

export interface Lesson extends LessonSummary {
  content: LessonContent;
  course_slug: string;
  course_title: string;
  course_level: string;
}

export interface ExerciseSummary {
  id: number;
  slug: string;
  module: Module;
  kind: "comprehension" | "dictation" | "task" | "conversation" | "pronunciation";
  title: string;
  title_fr: string;
  description: string;
  level: Level;
  exam: "general" | "TCF" | "TEF";
  duration_min: number;
  completed: boolean;
  best_score: number | null;
  attempts: number | null;
}

export interface ReadingContent {
  context_en: string;
  passage: Bi[];
  questions: PublicQuestion[];
}
export interface ListeningComprehensionContent {
  context_en: string;
  script: (Bi & { speaker?: string })[];
  questions: PublicQuestion[];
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
  user_role_en: string;
  goal_en: string;
  exam_task_en?: string;
  opening: Bi;
  key_phrases: Bi[];
  max_turns: number;
}
export interface SpeakingPronunciationContent {
  context_en: string;
  sentences: (Bi & { tip_en?: string })[];
}

export interface Exercise<C = unknown> extends Omit<ExerciseSummary, "completed" | "best_score" | "attempts"> {
  content: C;
}

export interface QuizSummary {
  id: number;
  slug: string;
  title: string;
  title_fr: string;
  description: string;
  level: string;
  category: "grammar" | "vocabulary" | "exam";
  exam: "general" | "TCF" | "TEF";
  time_limit_sec: number | null;
  question_count: number;
  completed: boolean;
  best_score: number | null;
  attempts: number | null;
}

export interface ResourceSummary {
  id: number;
  slug: string;
  title: string;
  title_fr: string;
  description: string;
  category: string;
  level: string;
  read_min: number;
}

export interface Correction {
  original: string;
  corrected: string;
  explanation_en: string;
}

export interface Evaluation {
  score: number;
  exam_score_20: number;
  estimated_level: string;
  summary_en: string;
  strengths: string[];
  improvements: string[];
  corrections: Correction[];
  corrected_text_fr: string;
  translation_en: string;
  source: "ai" | "heuristic";
  word_count?: number;
}

export type DiffOp = { type: "ok" | "missing" | "extra" | "wrong"; expected?: string; got?: string };
export interface DiffResult {
  expected: string;
  translation: string;
  given: string;
  accuracy: number;
  ops: DiffOp[];
}

export interface SpeakingReply {
  reply_fr: string;
  reply_en: string;
  user_text_en: string;
  correction: { has_error: boolean; original: string; corrected: string; explanation_en: string };
  conversation_complete: boolean;
}

export interface SavedWord {
  id: number;
  word_fr: string;
  word_en: string;
  context_fr: string;
  notes: string;
  mastery: number;
  review_count: number;
  next_review: string;
  created_at: string;
  due: boolean;
}

export interface Attempt {
  id: number;
  item_type: "lesson" | "exercise" | "quiz";
  item_id: number;
  module: Module | null;
  title: string;
  score: number | null;
  duration_sec: number | null;
  created_at: string;
}

export interface Meta {
  ai: boolean;
  translationProvider: string;
  discordInviteUrl: string | null;
}
