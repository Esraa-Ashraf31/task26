import { and, desc, eq, sql } from "drizzle-orm";
import express, { type Request } from "express";
import { db } from "../db/index.ts";
import { collections, flashcards } from "../db/schema.ts";
import { mapCollection } from "../lib/mappers.ts";
import { requireOwnedCollection } from "../lib/ownership.ts";
import { deleteImage } from "../lib/upload.ts";
import { validateBody, validateParams } from "../middleware/validate.ts";
import {
  collectionParamsSchema,
  insertCollectionSchema,
  updateCollectionSchema,
  type CollectionBody,
} from "../validation-schemas/collections.ts";

/// mounted in app.ts as: app.use("/api/collections", checkAuth, collectionsRouter)
export const collectionsRouter = express.Router();

async function getCardCount(collectionId: number) {
  const [row] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(flashcards)
    .where(eq(flashcards.collection_id, collectionId));

  return row?.count ?? 0;
}

collectionsRouter.get("/", async (req, res) => {
  const rows = await db
    .select({
      collection: collections,
      cardCount: sql<number>`count(${flashcards.id})::int`,
    })
    .from(collections)
    .leftJoin(flashcards, eq(flashcards.collection_id, collections.id))
    .where(eq(collections.user_id, req.user!.id))
    .groupBy(collections.id)
    .orderBy(desc(collections.created_at), desc(collections.id));

  return res.status(200).json({
    collections: rows.map((row) => mapCollection(row.collection, row.cardCount)),
  });
});

collectionsRouter.get(
  "/:collectionId",
  validateParams(collectionParamsSchema),
  async (req, res) => {
    const p = collectionParamsSchema.parse(req.params);

    const collection = await requireOwnedCollection(p.collectionId, req.user!.id);
    const cardCount = await getCardCount(collection.id);

    return res.status(200).json({
      collection: mapCollection(collection, cardCount),
    });
  },
);

collectionsRouter.post(
  "/",
  validateBody(insertCollectionSchema),
  async (req: Request<{}, {}, CollectionBody>, res) => {
    const [collection] = await db
      .insert(collections)
      .values({
        user_id: req.user!.id,
        title: req.body.title,
      })
      .returning();

    if (!collection) {
      throw new Error("could not create collection");
    }

    return res.status(201).json({
      collection: mapCollection(collection, 0),
    });
  },
);

collectionsRouter.patch(
  "/:collectionId",
  validateParams(collectionParamsSchema),
  validateBody(updateCollectionSchema),
  async (req: Request<Record<string, string>, {}, CollectionBody>, res) => {
    const p = collectionParamsSchema.parse(req.params);

    await requireOwnedCollection(p.collectionId, req.user!.id);

    const [collection] = await db
      .update(collections)
      .set({ title: req.body.title })
      .where(
        and(
          eq(collections.id, p.collectionId),
          eq(collections.user_id, req.user!.id),
        ),
      )
      .returning();

    if (!collection) {
      throw new Error("could not update collection");
    }

    const cardCount = await getCardCount(collection.id);

    return res.status(200).json({
      collection: mapCollection(collection, cardCount),
    });
  },
);

collectionsRouter.delete(
  "/:collectionId",
  validateParams(collectionParamsSchema),
  async (req, res) => {
    const p = collectionParamsSchema.parse(req.params);

    await requireOwnedCollection(p.collectionId, req.user!.id);

    /// get image names before the cascade removes the flashcards
    const cards = await db
      .select({
        front: flashcards.front_image_path,
        back: flashcards.back_image_path,
      })
      .from(flashcards)
      .where(eq(flashcards.collection_id, p.collectionId));

    await db
      .delete(collections)
      .where(
        and(
          eq(collections.id, p.collectionId),
          eq(collections.user_id, req.user!.id),
        ),
      );

    await Promise.all(
      cards.flatMap((card) => [deleteImage(card.front), deleteImage(card.back)]),
    );

    return res.status(200).json({
      ok: true,
    });
  },
);
