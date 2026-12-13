import { db, newId, type Exam } from "../db/db";

export const MAX_EXAM_NAME = 200;
const DAY_MS = 86_400_000;

/** Local midnight of the day containing `ms`. */
export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Parse an `<input type="date">` value (YYYY-MM-DD) as local midnight. Returns undefined when invalid. */
export function parseDateInput(value: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return undefined;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? undefined : d.getTime();
}

/** Format local midnight as an `<input type="date">` value. */
export function toDateInput(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function check(name: string, date: number): string {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Give the exam a name.");
  if (trimmed.length > MAX_EXAM_NAME) throw new Error("That name is too long.");
  if (!Number.isFinite(date)) throw new Error("Pick an exam date.");
  return trimmed;
}

export async function addExam(name: string, date: number, deckId?: string): Promise<Exam> {
  const now = Date.now();
  const exam: Exam = { id: newId(), name: check(name, date), date: startOfDay(date), createdAt: now, updatedAt: now };
  if (deckId) exam.deckId = deckId;
  await db.exams.add(exam);
  return exam;
}

export async function updateExam(id: string, name: string, date: number, deckId?: string): Promise<void> {
  const trimmed = check(name, date);
  const updated = await db.exams.update(id, {
    name: trimmed,
    date: startOfDay(date),
    deckId: deckId || undefined,
    updatedAt: Date.now(),
  });
  if (updated === 0) throw new Error("This exam no longer exists.");
}

export async function deleteExam(id: string): Promise<void> {
  await db.exams.delete(id);
}

export interface ExamRow {
  exam: Exam;
  /** Whole days from today to the exam day. 0 = today, negative = past. */
  daysLeft: number;
  deckName?: string;
  /** Cards still to learn per day until the exam. Undefined without a linked deck. */
  cardsPerDay?: number;
}

/**
 * Exams with their countdown and daily load, soonest first; past exams after upcoming ones.
 * Cards per day = active cards in the linked deck not yet in Review state, spread over the days left (min 1).
 */
export async function loadExamRows(now = Date.now()): Promise<ExamRow[]> {
  const exams = await db.exams.orderBy("date").toArray();
  const today = startOfDay(now);
  const rows = await Promise.all(
    exams.map(async (exam): Promise<ExamRow> => {
      const daysLeft = Math.round((exam.date - today) / DAY_MS);
      if (!exam.deckId) return { exam, daysLeft };
      const deck = await db.decks.get(exam.deckId);
      if (!deck) return { exam, daysLeft };
      const toLearn = await db.cards
        .where("deckId")
        .equals(deck.id)
        .filter((c) => c.status === "active" && c.state !== 2)
        .count();
      return { exam, daysLeft, deckName: deck.name, cardsPerDay: Math.ceil(toLearn / Math.max(1, daysLeft)) };
    }),
  );
  return [...rows.filter((r) => r.daysLeft >= 0), ...rows.filter((r) => r.daysLeft < 0).reverse()];
}

/** "Today", "Tomorrow", "In 5 days", "3 days ago". */
export function countdownLabel(daysLeft: number): string {
  if (daysLeft === 0) return "Today";
  if (daysLeft === 1) return "Tomorrow";
  if (daysLeft > 1) return `${daysLeft} days left`;
  return daysLeft === -1 ? "Yesterday" : `${-daysLeft} days ago`;
}
