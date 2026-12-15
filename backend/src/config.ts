// Loads backend/.env (if present) and exposes typed configuration.
import { existsSync } from "node:fs";

if (existsSync(".env") && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(".env");
}

// An empty credential variable (e.g. `ANTHROPIC_API_KEY=` copied from .env.example) can shadow
// other credential sources such as an `ant auth login` profile, so drop empty ones.
for (const key of ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN"]) {
  if (process.env[key] !== undefined && process.env[key]!.trim() === "") delete process.env[key];
}

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

const nodeEnv = process.env.NODE_ENV ?? "development";
const jwtSecret = process.env.JWT_SECRET ?? "";

if (nodeEnv === "production" && jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be set to at least 32 characters in production.");
}

export const config = {
  nodeEnv,
  port: num(process.env.PORT, 4000),
  databaseUrl:
    process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5433/gofrancais",
  jwtSecret: jwtSecret || "dev-only-insecure-secret-change-me-please-0123456789",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  corsOrigin: (process.env.CORS_ORIGIN ?? "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  // Translation providers (first configured one wins; MyMemory is the keyless fallback)
  deeplApiKey: process.env.DEEPL_API_KEY ?? "",
  googleTranslateApiKey: process.env.GOOGLE_TRANSLATE_API_KEY ?? "",
  libreTranslateUrl: process.env.LIBRETRANSLATE_URL ?? "",
  libreTranslateApiKey: process.env.LIBRETRANSLATE_API_KEY ?? "",

  // AI conversation partner + writing feedback. When no credential is configured the
  // app falls back to a scripted bot and heuristic feedback.
  aiEnabled: process.env.AI_ENABLED !== "false",
  aiModel: process.env.AI_MODEL ?? "claude-opus-5-5",

  // Public Discord invite for the community server where iTranslator is installed
  discordInviteUrl: process.env.DISCORD_INVITE_URL ?? "",
} as const;
