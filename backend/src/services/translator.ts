import { config } from "../config.js";
import { query } from "../db/pool.js";
import { HttpError } from "../middleware/http.js";

export type Lang = "fr" | "en";

export interface TranslationResult {
  text: string;
  provider: string;
  cached: boolean;
}

const TIMEOUT_MS = 8000;
export const MAX_TRANSLATE_CHARS = 3000;

// ───────────────────────── Providers ─────────────────────────

type Provider = { name: string; enabled: () => boolean; run: (text: string, s: Lang, t: Lang) => Promise<string> };

async function postJson(url: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.json() as Promise<any>;
}

const deepl: Provider = {
  name: "deepl",
  enabled: () => Boolean(config.deeplApiKey),
  async run(text, s, t) {
    const host = config.deeplApiKey.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
    const data = await postJson(
      `https://${host}/v2/translate`,
      { text: [text], source_lang: s.toUpperCase(), target_lang: t === "en" ? "EN-US" : "FR" },
      { Authorization: `DeepL-Auth-Key ${config.deeplApiKey}` },
    );
    return data.translations?.[0]?.text ?? "";
  },
};

const google: Provider = {
  name: "google",
  enabled: () => Boolean(config.googleTranslateApiKey),
  async run(text, s, t) {
    const data = await postJson(
      `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(config.googleTranslateApiKey)}`,
      { q: text, source: s, target: t, format: "text" },
    );
    return data.data?.translations?.[0]?.translatedText ?? "";
  },
};

const libre: Provider = {
  name: "libretranslate",
  enabled: () => Boolean(config.libreTranslateUrl),
  async run(text, s, t) {
    const data = await postJson(`${config.libreTranslateUrl.replace(/\/$/, "")}/translate`, {
      q: text,
      source: s,
      target: t,
      format: "text",
      ...(config.libreTranslateApiKey ? { api_key: config.libreTranslateApiKey } : {}),
    });
    return data.translatedText ?? "";
  },
};

/** Free, keyless fallback. Limited to ~500 chars per request, so long text is chunked. */
const myMemory: Provider = {
  name: "mymemory",
  enabled: () => true,
  async run(text, s, t) {
    const chunks = chunkText(text, 450);
    const out: string[] = [];
    for (const chunk of chunks) {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${s}|${t}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
      const data = (await res.json()) as any;
      if (data.quotaFinished || Number(data.responseStatus) !== 200) {
        throw new Error(`MyMemory: ${data.responseDetails ?? "quota reached"}`);
      }
      out.push(String(data.responseData?.translatedText ?? ""));
    }
    return out.join(" ");
  },
};

const PROVIDERS: Provider[] = [deepl, google, libre, myMemory];

export function activeProvider(): string {
  return PROVIDERS.find((p) => p.enabled())?.name ?? "none";
}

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

// ───────────────────────── Public API ─────────────────────────

const FRENCH_HINTS =
  /[àâçéèêëîïôûùüÿœæ]|\b(le|la|les|des|une?|est|et|je|tu|nous|vous|ils|elles|que|qui|pas|avec|pour|dans|sur|c'est|j'ai|bonjour|merci)\b/i;

/** Very small heuristic language detector for fr/en. */
export function detectLang(text: string): Lang {
  const frHits = (text.match(new RegExp(FRENCH_HINTS, "gi")) ?? []).length;
  const enHits = (text.match(/\b(the|and|is|are|you|I|we|they|with|for|this|that|of|to|in|hello|thanks)\b/gi) ?? []).length;
  return frHits >= enHits ? "fr" : "en";
}

export async function translate(rawText: string, source: Lang, target: Lang): Promise<TranslationResult> {
  const text = rawText.trim().replace(/\s+/g, " ");
  if (!text) return { text: "", provider: "none", cached: true };
  if (text.length > MAX_TRANSLATE_CHARS) throw new HttpError(400, `Text is too long (max ${MAX_TRANSLATE_CHARS} characters).`);
  if (source === target) return { text, provider: "identity", cached: true };

  const key = text.toLowerCase();

  // 1. Glossary for single French words
  if (source === "fr" && target === "en" && !/\s/.test(key)) {
    const g = await query<{ translation: string }>("SELECT translation FROM glossary WHERE word = $1", [key]);
    if (g.rows[0]) return { text: g.rows[0].translation, provider: "glossary", cached: true };
  }

  // 2. Cache
  const cached = await query<{ translated: string; provider: string }>(
    "SELECT translated, provider FROM translation_cache WHERE source_lang=$1 AND target_lang=$2 AND source_text=$3",
    [source, target, key],
  );
  if (cached.rows[0]) return { text: cached.rows[0].translated, provider: cached.rows[0].provider, cached: true };

  // 3. Providers in priority order
  const errors: string[] = [];
  for (const provider of PROVIDERS.filter((p) => p.enabled())) {
    try {
      const translated = (await provider.run(text, source, target)).trim();
      if (!translated) throw new Error("empty response");
      await query(
        `INSERT INTO translation_cache (source_lang, target_lang, source_text, translated, provider)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING`,
        [source, target, key, translated, provider.name],
      );
      return { text: translated, provider: provider.name, cached: false };
    } catch (err) {
      errors.push(`${provider.name}: ${(err as Error).message}`);
    }
  }
  console.warn("[translate] all providers failed:", errors.join(" | "));
  throw new HttpError(502, "Translation service is temporarily unavailable. Please try again in a moment.");
}

/** Clean a clicked token: "l'école," → "école", keeping the elided article for lookup fallback. */
export function normaliseWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/^[«"“(\[]+|[»"”)\].,!?;:…]+$/g, "")
    .trim();
}

export async function lookupWord(raw: string): Promise<{ word: string; translation: string; pos: string; provider: string }> {
  const word = normaliseWord(raw);
  if (!word) throw new HttpError(400, "Word is required");

  // Try the whole token, then without an elided prefix (l', d', j', qu', n', s', c', m', t').
  const candidates = [word];
  const elided = word.match(/^(l|d|j|qu|n|s|c|m|t)'(.+)$/);
  if (elided) candidates.push(elided[2]);

  for (const c of candidates) {
    const g = await query<{ translation: string; pos: string }>("SELECT translation, pos FROM glossary WHERE word = $1", [c]);
    if (g.rows[0]) return { word: c, translation: g.rows[0].translation, pos: g.rows[0].pos, provider: "glossary" };
  }
  const target = candidates[candidates.length - 1];
  const result = await translate(target, "fr", "en");
  return { word: target, translation: result.text, pos: "", provider: result.provider };
}
