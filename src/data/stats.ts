import { db } from "../db/db";

export type StatsRange = 7 | 30 | "all";

export interface Stats {
  totalReviews: number;
  /** Share of reviews of already-learned cards (Review state) answered Hard, Good or Easy. Undefined with no such reviews. */
  retention?: number;
  /** Cards by state, suspended cards excluded. */
  newCards: number;
  learningCards: number;
  reviewCards: number;
  suspendedCards: number;
  streak: number;
  /** Review-state cards falling due on each of the next 7 local days; index 0 is today (including overdue). */
  forecast: number[];
}

const DAY_MS = 86_400_000;

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Consecutive local days with at least one review. Not punishing: a day without reviews yet today
 * does not break the streak, which then counts back from yesterday.
 */
export function streakFromTimestamps(timestamps: number[], now: number): number {
  const days = new Set(timestamps.map(startOfDay));
  let cursor = startOfDay(now);
  if (!days.has(cursor)) cursor = startOfDay(cursor - 1);
  let streak = 0;
  while (days.has(cursor)) {
    streak++;
    cursor = startOfDay(cursor - 1);
  }
  return streak;
}

export async function loadStats(range: StatsRange, now = Date.now()): Promise<Stats> {
  const since = range === "all" ? 0 : startOfDay(now) - (range - 1) * DAY_MS;
  const [logs, allTimes, cards] = await Promise.all([
    db.reviewLogs.where("reviewedAt").aboveOrEqual(since).toArray(),
    db.reviewLogs.orderBy("reviewedAt").keys() as Promise<number[]>,
    db.cards.toArray(),
  ]);

  const mature = logs.filter((l) => l.stateBefore === 2);
  const retention = mature.length === 0 ? undefined : mature.filter((l) => l.rating > 1).length / mature.length;

  let newCards = 0;
  let learningCards = 0;
  let reviewCards = 0;
  let suspendedCards = 0;
  const forecast = new Array<number>(7).fill(0);
  const today = startOfDay(now);
  for (const c of cards) {
    if (c.status === "suspended") {
      suspendedCards++;
      continue;
    }
    if (c.state === 0) newCards++;
    else if (c.state === 2) {
      reviewCards++;
      const offset = Math.max(0, Math.round((startOfDay(c.due) - today) / DAY_MS));
      if (offset < 7) forecast[offset]++;
    } else learningCards++;
  }

  return {
    totalReviews: logs.length,
    retention,
    newCards,
    learningCards,
    reviewCards,
    suspendedCards,
    streak: streakFromTimestamps(allTimes, now),
    forecast,
  };
}

/** Local-midnight timestamps of days in [from, to) with at least one review. */
export async function loadActivityDays(from: number, to: number): Promise<Set<number>> {
  const times = (await db.reviewLogs.where("reviewedAt").between(from, to).keys()) as number[];
  return new Set(times.map(startOfDay));
}

/** When the next active card falls due after `now`, or undefined when nothing is scheduled. */
export async function nextDueAt(now = Date.now()): Promise<number | undefined> {
  const card = await db.cards
    .where("due")
    .above(now)
    .filter((c) => c.status === "active")
    .first();
  return card?.due;
}
