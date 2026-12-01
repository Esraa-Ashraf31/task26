import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { db, pool } from "./db/index.ts";
import { collections, flashcards, users } from "./db/schema.ts";

const demoUser = {
  email: "student@example.com",
  password: "password123",
};

const demoCollections = [
  {
    title: "Biology Chapter 1",
    cards: [
      { front: "What is the powerhouse of the cell?", back: "Mitochondria" },
      { front: "Where does photosynthesis occur?", back: "Chloroplast" },
      { front: "What carries genetic information?", back: "DNA" },
      { front: "What is the basic unit of life?", back: "The cell" },
    ],
  },
  {
    title: "Organic Chemistry",
    cards: [
      { front: "General formula of alkanes?", back: "CnH2n+2" },
      { front: "Functional group of alcohols?", back: "-OH (hydroxyl)" },
      { front: "What is an isomer?", back: "Same molecular formula, different structure" },
    ],
  },
  {
    title: "Spanish Basics",
    cards: [
      { front: "Hello", back: "Hola" },
      { front: "Thank you", back: "Gracias" },
      { front: "Good morning", back: "Buenos días" },
    ],
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(demoUser.password, 10);

  const [user] = await db
    .insert(users)
    .values({ email: demoUser.email, password_hash: passwordHash })
    .onConflictDoUpdate({
      target: users.email,
      set: { password_hash: passwordHash },
    })
    .returning();

  if (!user) {
    throw new Error("could not create demo user");
  }

  /// start fresh for the demo user (flashcards are removed by the cascade)
  await db.delete(collections).where(eq(collections.user_id, user.id));

  for (const item of demoCollections) {
    const [collection] = await db
      .insert(collections)
      .values({ user_id: user.id, title: item.title })
      .returning();

    if (!collection) continue;

    await db.insert(flashcards).values(
      item.cards.map((card) => ({
        collection_id: collection.id,
        front_text: card.front,
        back_text: card.back,
      })),
    );
  }

  console.log("seed complete");
  console.log(`user: ${demoUser.email} / ${demoUser.password}`);
}

main()
  .catch((error) => {
    console.log("seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
