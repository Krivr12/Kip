import { db } from "../db/db";
import { buildQueue, getReviewLimits } from "./review";

export interface DeckRow {
  id: string;
  name: string;
  createdAt: number;
  lastStudiedAt?: number;
  cardCount: number;
  dueCount: number;
}

/**
 * All decks with card and due counts, most recently updated first.
 * The due count uses the same queue the review screen builds, so the numbers match.
 */
export async function loadDeckRows(): Promise<DeckRow[]> {
  const [list, limits] = await Promise.all([db.decks.orderBy("updatedAt").reverse().toArray(), getReviewLimits()]);
  const now = Date.now();
  return Promise.all(
    list.map(async (d) => ({
      id: d.id,
      name: d.name,
      createdAt: d.createdAt,
      lastStudiedAt: d.lastStudiedAt,
      cardCount: await db.cards.where("deckId").equals(d.id).count(),
      dueCount: (await buildQueue(d.id, limits, now)).length,
    })),
  );
}
