import Dexie from "dexie";
import { fsrs, generatorParameters, type Card as FsrsCard, type FSRS, type Grade, type State } from "ts-fsrs";
import { db, newId, type Card, type CardSchedule, type ReviewLog } from "../db/db";
import { getNumberSetting } from "./settings";

/** Setting keys for review preferences. Presets (Chill 85 / Standard 90 / Exam 95) are chosen in Settings. */
export const REVIEW_SETTING_KEYS = {
  retention: "retention",
  newPerDay: "newPerDay",
  reviewsPerDay: "reviewsPerDay",
} as const;

export const DEFAULT_RETENTION = 0.9;
export const DEFAULT_NEW_PER_DAY = 20;
export const DEFAULT_REVIEWS_PER_DAY = 200;

/** Learning cards due within this window are shown again in the same session. */
export const LEARNING_WINDOW_MS = 30 * 60_000;

export interface ReviewLimits {
  retention: number;
  newPerDay: number;
  reviewsPerDay: number;
}

export async function getReviewLimits(): Promise<ReviewLimits> {
  const [retention, newPerDay, reviewsPerDay] = await Promise.all([
    getNumberSetting(REVIEW_SETTING_KEYS.retention),
    getNumberSetting(REVIEW_SETTING_KEYS.newPerDay),
    getNumberSetting(REVIEW_SETTING_KEYS.reviewsPerDay),
  ]);
  return {
    retention: retention !== undefined && retention > 0.7 && retention < 0.99 ? retention : DEFAULT_RETENTION,
    newPerDay: newPerDay !== undefined && newPerDay >= 0 ? Math.floor(newPerDay) : DEFAULT_NEW_PER_DAY,
    reviewsPerDay: reviewsPerDay !== undefined && reviewsPerDay >= 0 ? Math.floor(reviewsPerDay) : DEFAULT_REVIEWS_PER_DAY,
  };
}

/** One scheduler per retention target. Its parameters are the ts-fsrs defaults. */
const schedulers = new Map<number, FSRS>();
function schedulerFor(retention: number): FSRS {
  let f = schedulers.get(retention);
  if (!f) {
    f = fsrs(generatorParameters({ request_retention: retention }));
    schedulers.set(retention, f);
  }
  return f;
}

/** Map a stored card (epoch ms, camelCase) to a ts-fsrs card. */
export function toFsrsCard(card: CardSchedule): FsrsCard {
  return {
    due: new Date(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsedDays,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state as State,
    last_review: card.lastReview !== undefined ? new Date(card.lastReview) : undefined,
  };
}

export function fromFsrsCard(c: FsrsCard): CardSchedule {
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
    lastReview: c.last_review?.getTime(),
  };
}

/** Milliseconds until each grade would make the card due again. */
export type IntervalPreview = Record<Grade, number>;

export function previewIntervals(card: Card, retention: number, now: number): IntervalPreview {
  const record = schedulerFor(retention).repeat(toFsrsCard(card), new Date(now));
  return {
    1: record[1].card.due.getTime() - now,
    2: record[2].card.due.getTime() - now,
    3: record[3].card.due.getTime() - now,
    4: record[4].card.due.getTime() - now,
  };
}

/** Short label for an interval, e.g. "<1m", "10m", "3d", "2mo", "1y". */
export function formatInterval(ms: number): string {
  const minutes = ms / 60_000;
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)}h`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, "")}y`;
}

/** Schedule columns of a card, copied from a snapshot for undo. */
function scheduleOf(card: Card): CardSchedule {
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsedDays,
    scheduledDays: card.scheduledDays,
    learningSteps: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.lastReview,
  };
}

export interface GradeResult {
  /** The card as it is now stored. */
  card: Card;
  /** The card before this review. Used by undo. */
  before: Card;
  log: ReviewLog;
}

/**
 * Apply one grade: update FSRS state, write the review log, and touch the deck, all in one transaction.
 * `durationMs` is the time the card was on screen.
 */
export async function gradeCard(card: Card, rating: Grade, durationMs: number, retention: number): Promise<GradeResult> {
  const now = Date.now();
  const next = schedulerFor(retention).next(toFsrsCard(card), new Date(now), rating).card;
  const schedule = fromFsrsCard(next);
  const updated: Card = { ...card, ...schedule, updatedAt: now };
  const log: ReviewLog = {
    id: newId(),
    cardId: card.id,
    deckId: card.deckId,
    rating,
    reviewedAt: now,
    durationMs: Math.max(0, Math.round(durationMs)),
    stateBefore: card.state,
    dueBefore: card.due,
    stabilityBefore: card.stability,
    difficultyBefore: card.difficulty,
    elapsedDays: card.elapsedDays,
    scheduledDays: card.scheduledDays,
  };
  await db.transaction("rw", db.decks, db.cards, db.reviewLogs, async () => {
    const stored = await db.cards.get(card.id);
    if (!stored) throw new Error("Card not found.");
    await db.cards.update(card.id, { ...schedule, updatedAt: now });
    await db.reviewLogs.add(log);
    await db.decks.update(card.deckId, { lastStudiedAt: now, updatedAt: now });
  });
  return { card: updated, before: card, log };
}

/** Restore a card to its pre-review state and remove that review's log. */
export async function undoReview(before: Card, logId: string): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", db.decks, db.cards, db.reviewLogs, async () => {
    await db.cards.update(before.id, { ...scheduleOf(before), updatedAt: now });
    await db.reviewLogs.delete(logId);
    await db.decks.update(before.deckId, { updatedAt: now });
  });
}

/** Start of the local day, as epoch ms. */
function startOfToday(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Daily queue for one deck: due reviews first (earliest due first), then new cards (oldest first),
 * capped by the daily limits minus what was already done today. Learning cards due within the
 * learning window are included so short steps can finish in the same session.
 */
export async function buildQueue(deckId: string, limits: ReviewLimits, now: number): Promise<Card[]> {
  const [cards, todaysLogs] = await Promise.all([
    db.cards.where("deckId").equals(deckId).filter((c) => c.status === "active").toArray(),
    db.reviewLogs
      .where("[deckId+reviewedAt]")
      .between([deckId, startOfToday(now)], [deckId, Dexie.maxKey])
      .toArray(),
  ]);
  let newDone = 0;
  let reviewsDone = 0;
  for (const log of todaysLogs) {
    if (log.stateBefore === 0) newDone++;
    else reviewsDone++;
  }
  const reviewCap = Math.max(0, limits.reviewsPerDay - reviewsDone);
  const newCap = Math.max(0, limits.newPerDay - newDone);

  const reviews = cards
    .filter((c) => (c.state === 1 || c.state === 3 ? c.due <= now + LEARNING_WINDOW_MS : c.state === 2 && c.due <= now))
    .sort((a, b) => a.due - b.due || a.id.localeCompare(b.id))
    .slice(0, reviewCap);
  const news = cards
    .filter((c) => c.state === 0)
    .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
    .slice(0, newCap);
  return [...reviews, ...news];
}

/* ---------------------------------------------------------------------------------------------
 * Cram mode: every active card in a deck, in one session. It never writes to the FSRS schedule or
 * the review log, so cramming cannot distort long-term intervals. Ordering and repeats live here.
 * ------------------------------------------------------------------------------------------- */

/** A solid card is shown only after this many weaker cards. Pattern: weak, weak, weak, solid, ... */
export const CRAM_WEAK_RUN = 3;

/** Difficulty (FSRS scale 1–10) below which a learned, never-lapsed card counts as solid. */
const SOLID_DIFFICULTY = 5;

/** How many cards later a card returns in a cram session after each answer. `null` means done. */
const CRAM_AGAIN_GAP = 3;
const CRAM_HARD_GAP = 6;
const CRAM_GOOD_GAP = 10;
/** Consecutive Good answers needed to finish a card in cram. Easy finishes it at once. */
const CRAM_GOOD_STREAK = 2;

/** Learned, never lapsed, and easy for this student. These are the cards that can wait. */
export function isSolid(card: Card): boolean {
  return card.state === 2 && card.lapses === 0 && card.difficulty < SOLID_DIFFICULTY;
}

/** Higher = needs more work. Unseen cards first, then learning/relearning, then by difficulty and lapses. */
function weakness(card: Card): number {
  if (card.state === 0) return 100;
  if (card.state === 1 || card.state === 3) return 50 + card.difficulty;
  return card.difficulty + Math.min(card.lapses, 5) * 2;
}

/** Order cards for cramming: weakest first, with one solid card slipped in after every CRAM_WEAK_RUN weak ones. */
export function orderForCram(cards: Card[]): Card[] {
  const weak = cards
    .filter((c) => !isSolid(c))
    .sort((a, b) => weakness(b) - weakness(a) || a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  const solid = cards
    .filter(isSolid)
    .sort((a, b) => b.difficulty - a.difficulty || a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  const out: Card[] = [];
  let w = 0;
  let s = 0;
  while (w < weak.length) {
    for (let k = 0; k < CRAM_WEAK_RUN && w < weak.length; k++) out.push(weak[w++]);
    if (s < solid.length) out.push(solid[s++]);
  }
  while (s < solid.length) out.push(solid[s++]);
  return out;
}

export async function buildCramQueue(deckId: string): Promise<Card[]> {
  const cards = await db.cards.where("deckId").equals(deckId).filter((c) => c.status === "active").toArray();
  return orderForCram(cards);
}

/**
 * What a cram answer does. `offset` is how many cards later the card returns (null = finished for this
 * session). `streak` is the card's consecutive Good answers after this one.
 */
export function cramOutcome(rating: Grade, streak: number): { offset: number | null; streak: number } {
  if (rating === 1) return { offset: CRAM_AGAIN_GAP, streak: 0 };
  if (rating === 2) return { offset: CRAM_HARD_GAP, streak: 0 };
  if (rating === 3) {
    const next = streak + 1;
    return next >= CRAM_GOOD_STREAK ? { offset: null, streak: next } : { offset: CRAM_GOOD_GAP, streak: next };
  }
  return { offset: null, streak: streak + 1 };
}

/** Quadrant sub-label in cram mode, e.g. "3 cards later" or "Done". */
export function cramHint(rating: Grade, streak: number): string {
  const { offset } = cramOutcome(rating, streak);
  if (offset === null) return "Done";
  return `${offset} cards later`;
}

/* ---------------------------------------------------------------------------------------------
 * Practice modes (One pass, Endless): every active card, never written to the FSRS schedule or the
 * review log. One pass shows each card once in deck order. Endless shuffles and loops until stopped.
 * ------------------------------------------------------------------------------------------- */

/** Fisher–Yates shuffle into a new array. */
export function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export async function buildPracticeQueue(deckId: string, order: "deck" | "shuffle"): Promise<Card[]> {
  const cards = await db.cards.where("deckId").equals(deckId).filter((c) => c.status === "active").toArray();
  if (order === "shuffle") return shuffled(cards);
  return cards.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

/** Endless mode: how many cards later a card returns after each answer. Good and Easy go to the end of the loop. */
const ENDLESS_AGAIN_GAP = 3;
const ENDLESS_HARD_GAP = 6;

export function endlessOffset(rating: Grade, queueLength: number): number {
  if (rating === 1) return Math.min(ENDLESS_AGAIN_GAP, queueLength);
  if (rating === 2) return Math.min(ENDLESS_HARD_GAP, queueLength);
  return queueLength;
}

/** Grade sub-label in practice modes. */
export function practiceHint(mode: "onepass" | "endless", rating: Grade, queueLength: number): string {
  if (mode === "onepass") return rating === 1 ? "Missed" : "Next";
  const offset = endlessOffset(rating, queueLength);
  return offset >= queueLength ? "Later" : `${offset} later`;
}
