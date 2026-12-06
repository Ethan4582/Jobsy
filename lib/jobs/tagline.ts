import { z } from "zod";
export const MAX_TAGLINE_WORDS = 11;
export const TAGLINE_REFERENCE = "India's payments app for users above 11, supporting UPI and FamCard.";
export function wordCount(text: string): number { return text.trim() ? text.trim().split(/\s+/u).length : 0; }
export const taglineSchema = z.string().trim().max(160).refine(value => wordCount(value) <= MAX_TAGLINE_WORDS, { message: `Company subheadings must contain at most ${MAX_TAGLINE_WORDS} words.` });
export const taglineInstructions = `Write a factual company tagline of at most ${MAX_TAGLINE_WORDS} whitespace-separated words and 160 characters. Reference for maximum length: "${TAGLINE_REFERENCE}" (${MAX_TAGLINE_WORDS} words). Do not copy its facts to other companies. Count the words before returning. Never exceed ${MAX_TAGLINE_WORDS} words; do not pad shorter taglines. Use only supplied evidence and leave unsupported fields empty.`;
