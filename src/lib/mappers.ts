import type { Collection, Flashcard, User } from "../db/schema.ts";
import type {
  CollectionDto,
  FlashcardDto,
  UserDto,
} from "../shared/types.ts";

/// password_hash is never returned
export function mapUser(row: User): UserDto {
  return {
    id: row.id,
    email: row.email,
    createdAt: row.created_at.toISOString(),
  };
}

export function mapCollection(row: Collection, cardCount: number): CollectionDto {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    cardCount: cardCount,
    createdAt: row.created_at.toISOString(),
  };
}

function imageUrl(filename: string | null): string | null {
  if (!filename) return null;
  return `/uploads/${filename}`;
}

export function mapFlashcard(row: Flashcard): FlashcardDto {
  return {
    id: row.id,
    collectionId: row.collection_id,
    frontText: row.front_text,
    frontImageUrl: imageUrl(row.front_image_path),
    backText: row.back_text,
    backImageUrl: imageUrl(row.back_image_path),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
