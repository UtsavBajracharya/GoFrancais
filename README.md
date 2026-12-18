# GoFrançais

A web LMS for learning French and preparing for the **TCF Canada** and **TEF Canada** exams. The interface is in English; all learning content is in French, and every sentence and word can be translated to English.

## Features

- **Courses & lessons**: 6 courses (A1 → C1, plus TCF and TEF strategy courses). Lessons include bilingual examples, tables, dialogues, vocabulary and a practice check.
- **Four skill modules**:
  - **Reading**: texts you read sentence by sentence, with a translation toggle and comprehension questions.
  - **Listening**: recordings with speed control, comprehension questions and dictations with a word-by-word diff.
  - **Writing**: TCF/TEF tasks with a word counter, useful phrases and model answers, then a score out of 20, corrections, a corrected version and an English translation.
  - **Speaking**: a voice partner. The bot speaks French aloud, listens to you through the microphone, replies, translates every turn and corrects mistakes. It also has pronunciation drills and a link to a Discord server running the **iTranslator** bot.
- **Quizzes and timed mock exams**, with answers and explanations after you submit.
- **Translation everywhere**:
  - Click any French word for its meaning.
  - Select any text to translate it.
  - Use the full FR↔EN translator, which keeps a history.
- **My Vocabulary**: save words, then review them with spaced-repetition flashcards.
- **Account**: register and log in, a dashboard (streak, XP, weekly chart, module progress), activity history with full feedback, and an editable profile, preferences and password. You can also reset your progress or delete your account.

## Stack

| Part | Tech |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| Backend | Node.js, Express 5, TypeScript, Zod, JWT auth |
| Database | PostgreSQL 17 |
| Speech | Browser Web Speech API (speech recognition + French text-to-speech) |
| AI (optional) | Claude API: conversation partner, writing and speaking evaluation |
| Translation | DeepL, Google, LibreTranslate or MyMemory (free, no key), cached in Postgres |

## Getting started

Requirements: Node.js 20.6+ and Docker. You can use a local PostgreSQL instead of Docker.

```bash
# 1. Database (Postgres on localhost:5434)
docker compose up -d

# 2. Backend (http://localhost:4000)
cd backend
cp .env.example .env          # then set JWT_SECRET (and optional keys, see below)
npm install
npm run db:setup              # creates the database, tables and seed content
npm run dev

# 3. Frontend (http://localhost:3000), in a second terminal
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 and create an account.

`npm run db:seed` can be re-run at any time. It upserts content by slug, so learners' progress is preserved.

## Configuration (`backend/.env`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. The default matches `docker-compose.yml` (port 5434). |
| `JWT_SECRET` | Required in production: 32+ random characters. |
| `CORS_ORIGIN` | Comma-separated frontend origins. |
| `ANTHROPIC_API_KEY` | Enables the AI conversation partner and detailed writing/speaking feedback. You can run `ant auth login` instead. |
| `AI_ENABLED`, `AI_MODEL` | Switch AI off, or choose the model (default `claude-opus-5-5`). |
| `DEEPL_API_KEY` / `GOOGLE_TRANSLATE_API_KEY` / `LIBRETRANSLATE_URL` | Optional translation providers; the first one configured is used. With none, the free MyMemory API is used. |
| `DISCORD_INVITE_URL` | Invite link to your Discord server with the iTranslator bot installed. It is shown on the Speaking page. |

### Without an AI key

The app still works fully:
- The speaking bot follows a scripted conversation for each scenario, and still translates your turns.
- Writing and speaking get an automatic estimate based on length, vocabulary variety, connectors and the use of key phrases.

The UI labels these results as "Guided script" or "Automatic estimate".

### Speech in the browser

- Voice input uses the browser's speech recognition, which works best in **Chrome or Edge** on a computer and needs microphone permission. Without it, learners can type their answers instead.
- Audio playback uses the French voices installed on the device.

### Discord / iTranslator

iTranslator is a Discord bot with no public API, so it can't be embedded in the web app. Instead:
1. Create a Discord server.
2. Add iTranslator to it from its listing.
3. Put the server's invite link in `DISCORD_INVITE_URL`.

Learners then see a "Practise on Discord" card on the Speaking page.

## Project layout

```
backend/src
  routes/      account, content (courses/lessons/resources), practice (exercises/quizzes/speaking/writing), learner (translate/vocabulary/dashboard/history)
  services/    translator, ai (Claude), fallback (no-AI scoring), grading, activity (progress/streak/XP)
  db/          schema, migrate, seed/ (all course, exercise, quiz, document and glossary content)
frontend/src
  app/(auth)   login, register
  app/(app)    dashboard, courses, lessons, reading/listening/writing/speaking, practice/[slug], quizzes, exam-prep, resources, translator, vocabulary, history, profile
  components/  AppShell, translate (word popover, bilingual lines, selection translator), QuestionCard, practice, ui
  lib/         api client, auth context, speech (TTS + recognition)
```

## Scripts

| Where | Command | What it does |
|---|---|---|
| backend | `npm run dev` | API with reload |
| backend | `npm run build && npm start` | Production build and run |
| backend | `npm run db:migrate` / `db:seed` / `db:setup` | Schema, content, or both |
| frontend | `npm run dev` / `npm run build` / `npm run lint` | Next.js |
