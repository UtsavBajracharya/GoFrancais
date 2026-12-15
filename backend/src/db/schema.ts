// Idempotent schema. Run with `npm run db:migrate`.
export const schemaSql = /* sql */ `
CREATE TABLE IF NOT EXISTS users (
  id                 SERIAL PRIMARY KEY,
  name               TEXT NOT NULL,
  email              TEXT NOT NULL UNIQUE,
  password_hash      TEXT NOT NULL,
  level              TEXT NOT NULL DEFAULT 'A1',
  target_exam        TEXT NOT NULL DEFAULT 'TCF',
  target_level       TEXT NOT NULL DEFAULT 'B2',
  exam_date          DATE,
  native_language    TEXT NOT NULL DEFAULT 'English',
  daily_goal_minutes INTEGER NOT NULL DEFAULT 20,
  bio                TEXT NOT NULL DEFAULT '',
  show_translations  BOOLEAN NOT NULL DEFAULT TRUE,
  speech_rate        REAL NOT NULL DEFAULT 0.9,
  streak             INTEGER NOT NULL DEFAULT 0,
  last_active_date   DATE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Content ----------
CREATE TABLE IF NOT EXISTS courses (
  id           SERIAL PRIMARY KEY,
  slug         TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  title_fr     TEXT NOT NULL,
  description  TEXT NOT NULL,
  level        TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'general',  -- general | tcf | tef
  color        TEXT NOT NULL DEFAULT 'blue',
  sort_order   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS lessons (
  id           SERIAL PRIMARY KEY,
  course_id    INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  slug         TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  title_fr     TEXT NOT NULL,
  summary      TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 10,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  content      JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS lessons_course_idx ON lessons(course_id, sort_order);

CREATE TABLE IF NOT EXISTS exercises (
  id           SERIAL PRIMARY KEY,
  slug         TEXT NOT NULL UNIQUE,
  module       TEXT NOT NULL CHECK (module IN ('reading','writing','listening','speaking')),
  kind         TEXT NOT NULL,                     -- comprehension | dictation | task | conversation | pronunciation
  title        TEXT NOT NULL,
  title_fr     TEXT NOT NULL,
  description  TEXT NOT NULL,
  level        TEXT NOT NULL,
  exam         TEXT NOT NULL DEFAULT 'general',   -- general | TCF | TEF
  duration_min INTEGER NOT NULL DEFAULT 10,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  content      JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS exercises_module_idx ON exercises(module, sort_order);

CREATE TABLE IF NOT EXISTS quizzes (
  id           SERIAL PRIMARY KEY,
  slug         TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  title_fr     TEXT NOT NULL,
  description  TEXT NOT NULL,
  level        TEXT NOT NULL,
  category     TEXT NOT NULL,                     -- grammar | vocabulary | exam
  exam         TEXT NOT NULL DEFAULT 'general',
  time_limit_sec INTEGER,                         -- null = untimed
  sort_order   INTEGER NOT NULL DEFAULT 0,
  questions    JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS resources (
  id           SERIAL PRIMARY KEY,
  slug         TEXT NOT NULL UNIQUE,
  title        TEXT NOT NULL,
  title_fr     TEXT NOT NULL,
  description  TEXT NOT NULL,
  category     TEXT NOT NULL,                     -- grammar | vocabulary | exam-guide | culture
  level        TEXT NOT NULL,
  read_min     INTEGER NOT NULL DEFAULT 5,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  body         TEXT NOT NULL                      -- Markdown
);

CREATE TABLE IF NOT EXISTS glossary (
  word         TEXT PRIMARY KEY,                  -- lowercase French
  translation  TEXT NOT NULL,
  pos          TEXT NOT NULL DEFAULT '',
  gender       TEXT NOT NULL DEFAULT ''
);

-- ---------- Learner data ----------
CREATE TABLE IF NOT EXISTS progress (
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type    TEXT NOT NULL CHECK (item_type IN ('lesson','exercise','quiz')),
  item_id      INTEGER NOT NULL,
  status       TEXT NOT NULL DEFAULT 'completed',
  best_score   REAL,                              -- percent 0-100
  last_score   REAL,
  attempts     INTEGER NOT NULL DEFAULT 1,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS attempts (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type    TEXT NOT NULL,                     -- lesson | exercise | quiz
  item_id      INTEGER NOT NULL,
  module       TEXT,                              -- reading | writing | listening | speaking | null
  title        TEXT NOT NULL,
  score        REAL,                              -- percent 0-100
  duration_sec INTEGER,
  response     JSONB NOT NULL DEFAULT '{}'::jsonb,
  feedback     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS attempts_user_idx ON attempts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS saved_words (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word_fr      TEXT NOT NULL,
  word_en      TEXT NOT NULL,
  context_fr   TEXT NOT NULL DEFAULT '',
  notes        TEXT NOT NULL DEFAULT '',
  mastery      INTEGER NOT NULL DEFAULT 0,        -- 0..5
  review_count INTEGER NOT NULL DEFAULT 0,
  next_review  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, word_fr)
);

CREATE TABLE IF NOT EXISTS translation_history (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_text  TEXT NOT NULL,
  translated   TEXT NOT NULL,
  source_lang  TEXT NOT NULL,
  target_lang  TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS translation_history_user_idx ON translation_history(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS translation_cache (
  source_lang  TEXT NOT NULL,
  target_lang  TEXT NOT NULL,
  source_text  TEXT NOT NULL,
  translated   TEXT NOT NULL,
  provider     TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (source_lang, target_lang, source_text)
);

CREATE TABLE IF NOT EXISTS study_days (
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day          DATE NOT NULL,
  minutes      INTEGER NOT NULL DEFAULT 0,
  xp           INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
`;
