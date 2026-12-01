import { createInsertSchema } from "drizzle-orm/zod";
import z from "zod";
import { collections } from "../db/schema.ts";

export const collectionParamsSchema = z.object({
  collectionId: z.coerce
    .number("Invalid collection ID")
    .int("Invalid collection ID")
    .positive("Invalid collection ID"),
});

export const insertCollectionSchema = createInsertSchema(collections, {
  title: () =>
    z
      .string({ error: "Title is required" })
      .trim()
      .min(1, "Title is required")
      .max(100, "Title must be at most 100 characters"),
}).pick({ title: true });

/// rename uses the same rules (title is required)
export const updateCollectionSchema = insertCollectionSchema;

export type CollectionParams = z.infer<typeof collectionParamsSchema>;
export type CollectionBody = z.infer<typeof insertCollectionSchema>;
