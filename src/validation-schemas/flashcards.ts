import z from "zod";

export const cardsParamsSchema = z.object({
  collectionId: z.coerce
    .number("Invalid collection ID")
    .int("Invalid collection ID")
    .positive("Invalid collection ID"),
});

export const flashcardParamsSchema = cardsParamsSchema.extend({
  cardId: z.coerce
    .number("Invalid flashcard ID")
    .int("Invalid flashcard ID")
    .positive("Invalid flashcard ID"),
});

const frontText = z
  .string({ error: "Front text is required" })
  .trim()
  .min(1, "Front text is required")
  .max(2000, "Front text must be at most 2000 characters");

const backText = z
  .string({ error: "Back text is required" })
  .trim()
  .min(1, "Back text is required")
  .max(2000, "Back text must be at most 2000 characters");

/// boolean | "true" | "false"  ->  boolean
const removeFlag = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((value) => value === true || value === "true");

export const insertFlashcardSchema = z.object({
  frontText: frontText,
  backText: backText,
});

export const updateFlashcardSchema = z.object({
  frontText: frontText.optional(),
  backText: backText.optional(),
  removeFrontImage: removeFlag.optional(),
  removeBackImage: removeFlag.optional(),
});

export type CardsParams = z.infer<typeof cardsParamsSchema>;
export type FlashcardParams = z.infer<typeof flashcardParamsSchema>;
export type InsertFlashcardBody = z.infer<typeof insertFlashcardSchema>;
export type UpdateFlashcardBody = z.infer<typeof updateFlashcardSchema>;
