import { db, newId, type Deck } from "../db/db";
import { buildCard, MAX_CARD_CHARS } from "./cards";
import { requestPersistentStorage } from "./storage";

const MAX_DECK_NAME = 200;

/**
 * Create a deck, optionally with cards, in one transaction (a failure leaves nothing half-written).
 * Asks the browser for persistent storage on the way: the call starts first so it runs inside the
 * user's tap, and it is a cheap no-op once granted. All deck creation must go through here.
 */
export async function createDeck(name: string, cards: { front: string; back: string }[] = []): Promise<Deck> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Deck name is required.");
  if (trimmed.length > MAX_DECK_NAME) throw new Error("Deck name is too long.");
  if (cards.some((c) => !c.front || !c.back || c.front.length > MAX_CARD_CHARS || c.back.length > MAX_CARD_CHARS)) {
    throw new Error("Some cards are empty or too long.");
  }

  const now = Date.now();
  const deck: Deck = { id: newId(), name: trimmed, createdAt: now, updatedAt: now };
  const persistence = requestPersistentStorage();
  await db.transaction("rw", db.decks, db.cards, async () => {
    await db.decks.add(deck);
    await db.cards.bulkAdd(cards.map((c) => buildCard(deck.id, c.front, c.back, now)));
  });
  await persistence;
  return deck;
}

/** Rename a deck. Keeps the same validation as creation. */
export async function renameDeck(deckId: string, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Deck name is required.");
  if (trimmed.length > MAX_DECK_NAME) throw new Error("Deck name is too long.");
  const updated = await db.decks.update(deckId, { name: trimmed, updatedAt: Date.now() });
  if (updated === 0) throw new Error("This deck no longer exists.");
}

/** Delete a deck with its cards and review history, in one transaction. */
export async function deleteDeck(deckId: string): Promise<void> {
  await db.transaction("rw", db.decks, db.cards, db.reviewLogs, async () => {
    await db.reviewLogs.where("deckId").equals(deckId).delete();
    await db.cards.where("deckId").equals(deckId).delete();
    await db.decks.delete(deckId);
  });
}
