import { expect, it } from "vitest";
import { MAX_TAGLINE_WORDS, taglineInstructions, taglineSchema, wordCount } from "./tagline";
it("fixes the generation limit to the reference sentence's eleven words", () => {
  const reference = "Data and AI platform serving financial services across $10T+ in assets.";
  // Whitespace-separated words; punctuation and hyphenation do not add words.
  expect(wordCount(reference)).toBe(11);
  expect(MAX_TAGLINE_WORDS).toBe(11);
  expect(taglineInstructions).toContain("at most 11");
  expect(taglineSchema.safeParse(reference).success).toBe(true);
  expect(taglineSchema.safeParse(`${reference} More`).success).toBe(false);
});
it("accepts grounded shorter descriptions and normalizes surrounding whitespace", () => {
  expect(taglineSchema.parse("  Cloud security for growing teams.  ")).toBe("Cloud security for growing teams.");
  expect(wordCount("Cloud   security\nfor teams.")).toBe(4);
});
