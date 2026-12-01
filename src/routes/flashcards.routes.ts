import { and, asc, eq } from "drizzle-orm";
import express from "express";
import z from "zod";
import { db } from "../db/index.ts";
import { flashcards, type NewFlashcard } from "../db/schema.ts";
import { ValidationError } from "../lib/errors.ts";
import { mapFlashcard } from "../lib/mappers.ts";
import {
  requireOwnedCollection,
  requireOwnedFlashcard,
} from "../lib/ownership.ts";
import {
  cardImages,
  cleanupUploaded,
  deleteImage,
  getUploadedFile,
  getUploadedFiles,
} from "../lib/upload.ts";
import { validateParams } from "../middleware/validate.ts";
import {
  cardsParamsSchema,
  flashcardParamsSchema,
  insertFlashcardSchema,
  updateFlashcardSchema,
} from "../validation-schemas/flashcards.ts";

/// mounted in app.ts as: app.use("/api/collections/:collectionId/cards", checkAuth, flashcardsRouter)
/// mergeParams -> we can read :collectionId from the parent path
export const flashcardsRouter = express.Router({ mergeParams: true });

flashcardsRouter.get(
  "/",
  validateParams(cardsParamsSchema),
  async (req, res) => {
    const p = cardsParamsSchema.parse(req.params);

    await requireOwnedCollection(p.collectionId, req.user!.id);

    const cards = await db
      .select()
      .from(flashcards)
      .where(eq(flashcards.collection_id, p.collectionId))
      .orderBy(asc(flashcards.id));

    return res.status(200).json({
      cards: cards.map(mapFlashcard),
    });
  },
);

flashcardsRouter.post(
  "/",
  validateParams(cardsParamsSchema),
  cardImages,
  async (req, res) => {
    const p = cardsParamsSchema.parse(req.params);
    const files = getUploadedFiles(req);

    try {
      await requireOwnedCollection(p.collectionId, req.user!.id);

      /// body is validated here (not with validateBody) because multer parses it first
      const result = insertFlashcardSchema.safeParse(req.body ?? {});

      if (!result.success) {
        throw new ValidationError(
          "Invalid request body",
          z.treeifyError(result.error),
        );
      }

      const [card] = await db
        .insert(flashcards)
        .values({
          collection_id: p.collectionId,
          front_text: result.data.frontText,
          back_text: result.data.backText,
          front_image_path: getUploadedFile(req, "frontImage")?.filename ?? null,
          back_image_path: getUploadedFile(req, "backImage")?.filename ?? null,
        })
        .returning();

      if (!card) {
        throw new Error("could not create flashcard");
      }

      return res.status(201).json({
        card: mapFlashcard(card),
      });
    } catch (error) {
      /// anything failed -> remove the uploaded images
      await cleanupUploaded(files);
      throw error;
    }
  },
);

flashcardsRouter.patch(
  "/:cardId",
  validateParams(flashcardParamsSchema),
  cardImages,
  async (req, res) => {
    const p = flashcardParamsSchema.parse(req.params);
    const files = getUploadedFiles(req);

    try {
      const existing = await requireOwnedFlashcard(
        p.collectionId,
        p.cardId,
        req.user!.id,
      );

      const result = updateFlashcardSchema.safeParse(req.body ?? {});

      if (!result.success) {
        throw new ValidationError(
          "Invalid request body",
          z.treeifyError(result.error),
        );
      }

      const data = result.data;
      const frontFile = getUploadedFile(req, "frontImage");
      const backFile = getUploadedFile(req, "backImage");

      const nothingSent =
        data.frontText === undefined &&
        data.backText === undefined &&
        data.removeFrontImage === undefined &&
        data.removeBackImage === undefined &&
        !frontFile &&
        !backFile;

      if (nothingSent) {
        throw new ValidationError("At least one field or image must be provided");
      }

      const updates: Partial<NewFlashcard> = {
        updated_at: new Date(),
      };

      if (data.frontText !== undefined) updates.front_text = data.frontText;
      if (data.backText !== undefined) updates.back_text = data.backText;

      /// a new image replaces the old one, otherwise check the remove flag
      const replaceFront = Boolean(frontFile) || data.removeFrontImage === true;
      const replaceBack = Boolean(backFile) || data.removeBackImage === true;

      if (replaceFront) updates.front_image_path = frontFile?.filename ?? null;
      if (replaceBack) updates.back_image_path = backFile?.filename ?? null;

      const [card] = await db
        .update(flashcards)
        .set(updates)
        .where(
          and(
            eq(flashcards.id, p.cardId),
            eq(flashcards.collection_id, p.collectionId),
          ),
        )
        .returning();

      if (!card) {
        throw new Error("could not update flashcard");
      }

      /// remove old images from disk only after the DB update succeeded
      if (replaceFront) await deleteImage(existing.front_image_path);
      if (replaceBack) await deleteImage(existing.back_image_path);

      return res.status(200).json({
        card: mapFlashcard(card),
      });
    } catch (error) {
      await cleanupUploaded(files);
      throw error;
    }
  },
);

flashcardsRouter.delete(
  "/:cardId",
  validateParams(flashcardParamsSchema),
  async (req, res) => {
    const p = flashcardParamsSchema.parse(req.params);

    const card = await requireOwnedFlashcard(
      p.collectionId,
      p.cardId,
      req.user!.id,
    );

    await db.delete(flashcards).where(eq(flashcards.id, card.id));

    await Promise.all([
      deleteImage(card.front_image_path),
      deleteImage(card.back_image_path),
    ]);

    return res.status(200).json({
      ok: true,
    });
  },
);
