import { db, newId, type Deck } from "../db/db";
import { buildCard, MAX_CARD_CHARS, newCardSchedule } from "./cards";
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

/** Delete a deck with its cards and review history, in one transaction. Exams linked to it stay, unlinked. */
export async function deleteDeck(deckId: string): Promise<void> {
  await db.transaction("rw", [db.decks, db.cards, db.reviewLogs, db.exams], async () => {
    await db.reviewLogs.where("deckId").equals(deckId).delete();
    await db.cards.where("deckId").equals(deckId).delete();
    await db.decks.delete(deckId);
    await db.exams.where("deckId").equals(deckId).modify((e) => {
      delete e.deckId;
    });
  });
}

/** Copy a deck's cards into a new deck named "<name> (copy)". The copies start as new cards. */
export async function duplicateDeck(deckId: string): Promise<Deck> {
  const source = await db.decks.get(deckId);
  if (!source) throw new Error("This deck no longer exists.");
  const cards = (await db.cards.where("deckId").equals(deckId).toArray()).sort((a, b) => a.createdAt - b.createdAt);
  const name = `${source.name} (copy)`.slice(0, MAX_DECK_NAME);
  return createDeck(
    name,
    cards.filter((c) => c.front && c.back).map((c) => ({ front: c.front, back: c.back })),
  );
}

/**
 * Send every card in the deck back to New. Card text, suspensions and review history are kept,
 * so stats stay truthful; only the schedule starts over.
 */
export async function resetDeckProgress(deckId: string): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", db.decks, db.cards, async () => {
    if (!(await db.decks.get(deckId))) throw new Error("This deck no longer exists.");
    await db.cards
      .where("deckId")
      .equals(deckId)
      .modify((c) => {
        const fresh = newCardSchedule(now);
        Object.assign(c, fresh, { updatedAt: now });
        delete c.lastReview;
      });
    await db.decks.update(deckId, { updatedAt: now });
  });
}
