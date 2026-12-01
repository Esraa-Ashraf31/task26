import { defineRelations } from "drizzle-orm";
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password_hash: text("password_hash").notNull(),
  created_at: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  user_id: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  created_at: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const flashcards = pgTable("flashcards", {
  id: serial("id").primaryKey(),
  collection_id: integer("collection_id")
    .notNull()
    .references(() => collections.id, { onDelete: "cascade" }),
  front_text: text("front_text").notNull(),
  front_image_path: text("front_image_path"),
  back_text: text("back_text").notNull(),
  back_image_path: text("back_image_path"),
  created_at: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updated_at: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const relations = defineRelations(
  {
    users,
    collections,
    flashcards,
  },
  (r) => ({
    users: {
      collections: r.many.collections({
        from: r.users.id,
        to: r.collections.user_id,
      }),
    },
    collections: {
      user: r.one.users({
        from: r.collections.user_id,
        to: r.users.id,
      }),
      flashcards: r.many.flashcards({
        from: r.collections.id,
        to: r.flashcards.collection_id,
      }),
    },
    flashcards: {
      collection: r.one.collections({
        from: r.flashcards.collection_id,
        to: r.collections.id,
      }),
    },
  }),
);

export type User = typeof users.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type Flashcard = typeof flashcards.$inferSelect;
export type NewFlashcard = typeof flashcards.$inferInsert;
