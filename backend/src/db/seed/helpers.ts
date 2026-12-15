import type { Bi, Question } from "../../types.js";

/** Build a Bi from a [fr, en] tuple. */
export const bi = (fr: string, en: string): Bi => ({ fr, en });
export const bis = (pairs: [string, string][]): Bi[] => pairs.map(([fr, en]) => ({ fr, en }));

export function mcq(
  id: string,
  prompt_fr: string,
  prompt_en: string,
  options: [string, string][],
  answer: number,
  explanation_en: string,
): Question {
  return { id, type: "mcq", prompt_fr, prompt_en, options: bis(options), answer, explanation_en };
}

export function tf(
  id: string,
  prompt_fr: string,
  prompt_en: string,
  isTrue: boolean,
  explanation_en: string,
): Question {
  return {
    id,
    type: "truefalse",
    prompt_fr,
    prompt_en,
    options: bis([
      ["Vrai", "True"],
      ["Faux", "False"],
    ]),
    answer: isTrue ? 0 : 1,
    explanation_en,
  };
}

export function fill(
  id: string,
  prompt_fr: string,
  prompt_en: string,
  accepted: string[],
  explanation_en: string,
): Question {
  return { id, type: "fill", prompt_fr, prompt_en, answer: accepted, explanation_en };
}
