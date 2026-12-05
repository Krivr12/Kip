import { createEmptyCard } from "ts-fsrs";
import { db, newId, type Card, type CardSchedule } from "../db/db";

/** Max characters per card side. Matches the backup validator in backup.ts. */
export const MAX_CARD_CHARS = 20_000;

/** Fresh FSRS state for a new card, due now. Field names follow our camelCase schema. */
export function newCardSchedule(now: number): CardSchedule {
  const c = createEmptyCard(new Date(now));
  return {
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsedDays: c.elapsed_days,
    scheduledDays: c.scheduled_days,
    learningSteps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
  };
}

export function buildCard(deckId: string, front: string, back: string, now: number): Card {
  return {
    id: newId(),
    deckId,
    front,
    back,
    status: "active",
    createdAt: now,
    updatedAt: now,
    ...newCardSchedule(now),
  };
}

function checkSides(front: string, back: string): { front: string; back: string } {
  const f = front.trim();
  const b = back.trim();
  if (!f || !b) throw new Error("Both sides of the card need text.");
  if (f.length > MAX_CARD_CHARS || b.length > MAX_CARD_CHARS) throw new Error("That card is too long.");
  return { front: f, back: b };
}

export async function addCard(deckId: string, front: string, back: string): Promise<Card> {
  const sides = checkSides(front, back);
  const now = Date.now();
  const card = buildCard(deckId, sides.front, sides.back, now);
  await db.transaction("rw", db.decks, db.cards, async () => {
    if (!(await db.decks.get(deckId))) throw new Error("Deck not found.");
    await db.cards.add(card);
    await db.decks.update(deckId, { updatedAt: now });
  });
  return card;
}

/** Edit card text only. Scheduling state is left untouched. */
export async function updateCardText(cardId: string, front: string, back: string): Promise<void> {
  const sides = checkSides(front, back);
  const now = Date.now();
  await db.transaction("rw", db.decks, db.cards, async () => {
    const card = await db.cards.get(cardId);
    if (!card) throw new Error("Card not found.");
    await db.cards.update(cardId, { ...sides, updatedAt: now });
    await db.decks.update(card.deckId, { updatedAt: now });
  });
}

/** Delete a card. Its review history is kept so stats stay accurate. */
export async function deleteCard(cardId: string): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", db.decks, db.cards, async () => {
    const card = await db.cards.get(cardId);
    if (!card) return;
    await db.cards.delete(cardId);
    await db.decks.update(card.deckId, { updatedAt: now });
  });
}

/** Suspended cards stay in the deck but are left out of the daily queue. */
export async function suspendCard(cardId: string): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", db.decks, db.cards, async () => {
    const card = await db.cards.get(cardId);
    if (!card) throw new Error("Card not found.");
    await db.cards.update(cardId, { status: "suspended", updatedAt: now });
    await db.decks.update(card.deckId, { updatedAt: now });
  });
}
