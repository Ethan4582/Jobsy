import { z } from "zod";
export const MAX_TAGLINE_WORDS = 11;
export function wordCount(text: string): number { return text.trim() ? text.trim().split(/\s+/u).length : 0; }
export const taglineSchema = z.string().trim().max(160).refine(value => wordCount(value) <= MAX_TAGLINE_WORDS, { message: `Company subheadings must contain at most ${MAX_TAGLINE_WORDS} words.` });
export const taglineInstructions = `Write a factual company tagline of at most ${MAX_TAGLINE_WORDS} whitespace-separated words and 160 characters. Count the words before returning. Never exceed ${MAX_TAGLINE_WORDS} words; do not pad shorter taglines. Use only supplied evidence and leave unsupported fields empty.`;
