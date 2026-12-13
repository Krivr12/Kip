import Dexie, { type EntityTable } from "dexie";
import type { Card as FsrsCard } from "ts-fsrs";

/**
 * Local database (IndexedDB). All data stays on the device.
 * Schema changes must be a new `db.version(n)` with an upgrade step; never drop data.
 * Dates are stored as epoch milliseconds so exports/imports stay plain JSON.
 */

export interface Deck {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  lastStudiedAt?: number;
}

export type CardStatus = "active" | "suspended";

/** FSRS scheduling state, stored flat on the card. Mirrors ts-fsrs `Card` with dates as numbers. */
export interface CardSchedule {
  due: number;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  /** ts-fsrs State enum: 0 New, 1 Learning, 2 Review, 3 Relearning */
  state: FsrsCard["state"];
  lastReview?: number;
}

export interface Card extends CardSchedule {
  id: string;
  deckId: string;
  front: string;
  back: string;
  status: CardStatus;
  createdAt: number;
  updatedAt: number;
}

export interface ReviewLog {
  id: string;
  cardId: string;
  deckId: string;
  /** ts-fsrs Rating: 1 Again, 2 Hard, 3 Good, 4 Easy */
  rating: 1 | 2 | 3 | 4;
  reviewedAt: number;
  durationMs: number;
  /** Card state before the review, for stats and undo. */
  stateBefore: number;
  dueBefore: number;
  stabilityBefore: number;
  difficultyBefore: number;
  elapsedDays: number;
  scheduledDays: number;
}

/** An exam date, optionally linked to the deck that prepares for it. */
export interface Exam {
  id: string;
  name: string;
  /** Local midnight of the exam day, as epoch ms. */
  date: number;
  deckId?: string;
  createdAt: number;
  updatedAt: number;
}

/** Key/value app settings, e.g. { key: "retention", value: 0.9 }. */
export interface Setting {
  key: string;
  value: unknown;
}

export class KipDB extends Dexie {
  decks!: EntityTable<Deck, "id">;
  cards!: EntityTable<Card, "id">;
  reviewLogs!: EntityTable<ReviewLog, "id">;
  settings!: EntityTable<Setting, "key">;
  exams!: EntityTable<Exam, "id">;

  constructor() {
    super("kip");
    this.version(1).stores({
      decks: "id, name, updatedAt, lastStudiedAt",
      // [deckId+due] serves the daily queue; [deckId+state] serves new/learning/review counts.
      cards: "id, deckId, due, state, status, [deckId+due], [deckId+state]",
      reviewLogs: "id, cardId, deckId, reviewedAt, [deckId+reviewedAt]",
      settings: "key",
    });
    // v2 adds exams. Existing tables are unchanged, so no upgrade step is needed.
    this.version(2).stores({ exams: "id, date, deckId" });
  }
}

export const db = new KipDB();

export const newId = (): string => crypto.randomUUID();
