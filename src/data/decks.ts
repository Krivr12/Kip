import { db, newId, type Deck } from "../db/db";
import { requestPersistentStorage } from "./storage";

/**
 * Create an empty deck. The first deck creation asks the browser for persistent storage
 * (a user gesture is in progress, which Safari and Firefox expect). Later calls are cheap no-ops
 * once granted, and retry if the browser said no earlier.
 * Milestone 2 deck import must create decks through this function.
 */
export async function createDeck(name: string): Promise<Deck> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Deck name is required.");
  const now = Date.now();
  const deck: Deck = { id: newId(), name: trimmed, createdAt: now, updatedAt: now };
  // Start the request first so it runs inside the user's tap, then write the deck.
  const persistence = requestPersistentStorage();
  await db.decks.add(deck);
  await persistence;
  return deck;
}
