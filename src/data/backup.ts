import { db, type Card, type Deck, type Exam, type ReviewLog, type Setting } from "../db/db";
import { platform } from "../platform/platform";
import { BOOKKEEPING_KEYS, PREF_KEYS, SETTING_KEYS, getBooleanSetting, getNumberSetting, setSetting } from "./settings";

/**
 * Backup, restore, CSV export and clear-all. See agent-docs/SECURITY.md sections 2, 5 and 6.
 * Backup files are untrusted input: everything is validated and rebuilt field by field
 * before it touches the database, and the whole write happens in one transaction.
 */

export const BACKUP_VERSION = 1;

/** Show the backup nudge after this many reviews since the last export, or this many days. */
export const NUDGE_AFTER_REVIEWS = 100;
export const NUDGE_AFTER_DAYS = 7;
const NUDGE_SNOOZE_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const LIMITS = {
  fileBytes: 50 * 1024 * 1024,
  decks: 5_000,
  cards: 200_000,
  reviewLogs: 1_000_000,
  settings: 200,
  exams: 5_000,
  nameChars: 200,
  cardChars: 20_000,
  idChars: 100,
  keyChars: 100,
} as const;

export interface BackupFile {
  app: "kip";
  version: typeof BACKUP_VERSION;
  exportedAt: number;
  decks: Deck[];
  cards: Card[];
  reviewLogs: ReviewLog[];
  settings: Setting[];
  /** Added after version 1 shipped. Optional in the file so older backups still import. */
  exams: Exam[];
}

export interface BackupSummary {
  decks: number;
  cards: number;
  reviewLogs: number;
  exportedAt: number;
}

export class BackupError extends Error {}

// ---------- Export ----------

export async function buildBackup(): Promise<BackupFile> {
  return db.transaction("r", [db.decks, db.cards, db.reviewLogs, db.settings, db.exams], async () => {
    const [decks, cards, reviewLogs, settings, exams] = await Promise.all([
      db.decks.toArray(),
      db.cards.toArray(),
      db.reviewLogs.toArray(),
      db.settings.toArray(),
      db.exams.toArray(),
    ]);
    return {
      app: "kip" as const,
      version: BACKUP_VERSION,
      exportedAt: Date.now(),
      decks,
      cards,
      reviewLogs,
      settings: settings.filter((s) => !BOOKKEEPING_KEYS.includes(s.key)),
      exams,
    };
  });
}

function dateStamp(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Export the full library as `.json`. Uses the share sheet where available. */
export async function exportLibrary(): Promise<"shared" | "saved" | "cancelled"> {
  const backup = await buildBackup();
  const result = await platform.shareFile({
    filename: `kip-backup-${dateStamp(backup.exportedAt)}.json`,
    mimeType: "application/json",
    content: JSON.stringify(backup),
    title: "Kip backup",
  });
  if (result !== "cancelled") {
    await setSetting(SETTING_KEYS.lastExportAt, backup.exportedAt);
    await setSetting(SETTING_KEYS.nudgeSnoozedUntil, 0);
  }
  return result;
}

// ---------- CSV ----------

/** Prefix cells that spreadsheets would run as formulas. */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function cardsToCsv(cards: Pick<Card, "front" | "back">[]): string {
  return cards.map((c) => `${csvCell(c.front)},${csvCell(c.back)}`).join("\r\n") + "\r\n";
}

/** Export one deck as `front,back` CSV rows (no header row, so it re-imports as a plain paste). */
export async function exportDeckCsv(deckId: string): Promise<"shared" | "saved" | "cancelled"> {
  const deck = await db.decks.get(deckId);
  if (!deck) throw new BackupError("Deck not found.");
  const cards = (await db.cards.where("deckId").equals(deckId).toArray()).sort(
    (a, b) => a.createdAt - b.createdAt,
  );
  const safeName = deck.name.replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "") || "deck";
  return platform.shareFile({
    filename: `${safeName.slice(0, 60)}.csv`,
    mimeType: "text/csv",
    content: cardsToCsv(cards),
    title: deck.name,
  });
}

// ---------- Validation ----------

type Obj = Record<string, unknown>;

function fail(path: string, why: string): never {
  throw new BackupError(`This file isn't a valid Kip backup (${path}: ${why}).`);
}

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

function str(o: Obj, key: string, path: string, max: number, allowEmpty = false): string {
  const v = o[key];
  if (typeof v !== "string") fail(`${path}.${key}`, "expected text");
  if (v.length > max) fail(`${path}.${key}`, "too long");
  if (!allowEmpty && v.length === 0) fail(`${path}.${key}`, "empty");
  return v;
}

function num(o: Obj, key: string, path: string): number {
  const v = o[key];
  if (typeof v !== "number" || !Number.isFinite(v)) fail(`${path}.${key}`, "expected a number");
  return v;
}

function optNum(o: Obj, key: string, path: string): number | undefined {
  return o[key] === undefined ? undefined : num(o, key, path);
}

function oneOf<T extends number>(o: Obj, key: string, path: string, allowed: readonly T[]): T {
  const v = num(o, key, path);
  if (!allowed.includes(v as T)) fail(`${path}.${key}`, "unexpected value");
  return v as T;
}

function list(root: Obj, key: string, max: number): unknown[] {
  const v = root[key];
  if (!Array.isArray(v)) fail(key, "expected a list");
  if (v.length > max) fail(key, `more than ${max.toLocaleString()} items`);
  return v;
}

function parseDeck(raw: unknown, i: number): Deck {
  const p = `decks[${i}]`;
  if (!isObj(raw)) return fail(p, "expected an object");
  const lastStudiedAt = optNum(raw, "lastStudiedAt", p);
  return {
    id: str(raw, "id", p, LIMITS.idChars),
    name: str(raw, "name", p, LIMITS.nameChars),
    createdAt: num(raw, "createdAt", p),
    updatedAt: num(raw, "updatedAt", p),
    ...(lastStudiedAt !== undefined && { lastStudiedAt }),
  };
}

function parseCard(raw: unknown, i: number): Card {
  const p = `cards[${i}]`;
  if (!isObj(raw)) return fail(p, "expected an object");
  const status = raw.status;
  if (status !== "active" && status !== "suspended") fail(`${p}.status`, "unexpected value");
  const lastReview = optNum(raw, "lastReview", p);
  return {
    id: str(raw, "id", p, LIMITS.idChars),
    deckId: str(raw, "deckId", p, LIMITS.idChars),
    front: str(raw, "front", p, LIMITS.cardChars, true),
    back: str(raw, "back", p, LIMITS.cardChars, true),
    status,
    createdAt: num(raw, "createdAt", p),
    updatedAt: num(raw, "updatedAt", p),
    due: num(raw, "due", p),
    stability: num(raw, "stability", p),
    difficulty: num(raw, "difficulty", p),
    elapsedDays: num(raw, "elapsedDays", p),
    scheduledDays: num(raw, "scheduledDays", p),
    learningSteps: num(raw, "learningSteps", p),
    reps: num(raw, "reps", p),
    lapses: num(raw, "lapses", p),
    state: oneOf(raw, "state", p, [0, 1, 2, 3] as const),
    ...(lastReview !== undefined && { lastReview }),
  };
}

function parseLog(raw: unknown, i: number): ReviewLog {
  const p = `reviewLogs[${i}]`;
  if (!isObj(raw)) return fail(p, "expected an object");
  return {
    id: str(raw, "id", p, LIMITS.idChars),
    cardId: str(raw, "cardId", p, LIMITS.idChars),
    deckId: str(raw, "deckId", p, LIMITS.idChars),
    rating: oneOf(raw, "rating", p, [1, 2, 3, 4] as const),
    reviewedAt: num(raw, "reviewedAt", p),
    durationMs: num(raw, "durationMs", p),
    stateBefore: num(raw, "stateBefore", p),
    dueBefore: num(raw, "dueBefore", p),
    stabilityBefore: num(raw, "stabilityBefore", p),
    difficultyBefore: num(raw, "difficultyBefore", p),
    elapsedDays: num(raw, "elapsedDays", p),
    scheduledDays: num(raw, "scheduledDays", p),
  };
}

function parseExam(raw: unknown, i: number, deckIds: Set<string>): Exam {
  const p = `exams[${i}]`;
  if (!isObj(raw)) return fail(p, "expected an object");
  const exam: Exam = {
    id: str(raw, "id", p, LIMITS.idChars),
    name: str(raw, "name", p, LIMITS.nameChars),
    date: num(raw, "date", p),
    createdAt: num(raw, "createdAt", p),
    updatedAt: num(raw, "updatedAt", p),
  };
  // A link to a deck that is not in the file is dropped rather than rejected.
  if (raw.deckId !== undefined) {
    const deckId = str(raw, "deckId", p, LIMITS.idChars);
    if (deckIds.has(deckId)) exam.deckId = deckId;
  }
  return exam;
}

function parseSetting(raw: unknown, i: number): Setting {
  const p = `settings[${i}]`;
  if (!isObj(raw)) return fail(p, "expected an object");
  const key = str(raw, "key", p, LIMITS.keyChars);
  const value = raw.value;
  const ok =
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));
  if (!ok) fail(`${p}.value`, "expected text, number or true/false");
  if (typeof value === "string" && value.length > LIMITS.cardChars) fail(`${p}.value`, "too long");
  return { key, value };
}

function assertUnique(items: { id: string }[], name: string): void {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (seen.has(id)) fail(name, "duplicate id");
    seen.add(id);
  }
}

/** Validate untrusted backup JSON and return a clean copy. Throws `BackupError` on any problem. */
export function parseBackup(json: unknown): BackupFile {
  if (!isObj(json)) return fail("file", "expected an object");
  if (json.app !== "kip") fail("app", "not a Kip file");
  if (typeof json.version !== "number") fail("version", "missing");
  if (json.version > BACKUP_VERSION) {
    throw new BackupError("This backup was made by a newer version of Kip. Update the app and try again.");
  }
  if (json.version !== BACKUP_VERSION) fail("version", "unsupported");

  const decks = list(json, "decks", LIMITS.decks).map(parseDeck);
  const cards = list(json, "cards", LIMITS.cards).map(parseCard);
  const reviewLogs = list(json, "reviewLogs", LIMITS.reviewLogs).map(parseLog);
  const settings = list(json, "settings", LIMITS.settings)
    .map(parseSetting)
    .filter((s) => !BOOKKEEPING_KEYS.includes(s.key));

  assertUnique(decks, "decks");
  assertUnique(cards, "cards");
  assertUnique(reviewLogs, "reviewLogs");

  const deckIds = new Set(decks.map((d) => d.id));
  for (const [i, c] of cards.entries()) {
    if (!deckIds.has(c.deckId)) fail(`cards[${i}].deckId`, "deck is not in the file");
  }

  const exams = json.exams === undefined ? [] : list(json, "exams", LIMITS.exams).map((e, i) => parseExam(e, i, deckIds));
  assertUnique(exams, "exams");

  return {
    app: "kip",
    version: BACKUP_VERSION,
    exportedAt: num(json, "exportedAt", "file"),
    decks,
    cards,
    reviewLogs,
    settings,
    exams,
  };
}

export function summarize(backup: BackupFile): BackupSummary {
  return {
    decks: backup.decks.length,
    cards: backup.cards.length,
    reviewLogs: backup.reviewLogs.length,
    exportedAt: backup.exportedAt,
  };
}

/** Read and validate a user-picked `.json` file. Nothing is written to the database. */
export async function readBackupFile(file: File): Promise<BackupFile> {
  if (file.size > LIMITS.fileBytes) {
    throw new BackupError("This file is too large to be a Kip backup (limit 50 MB).");
  }
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new BackupError("This file isn't valid JSON, so it can't be a Kip backup.");
  }
  return parseBackup(json);
}

// ---------- Import ----------

export type ImportMode = "merge" | "replace";

async function existingKeys(table: { toCollection(): { primaryKeys(): Promise<unknown[]> } }) {
  return new Set((await table.toCollection().primaryKeys()) as string[]);
}

/**
 * Write a validated backup. One transaction: if anything fails, nothing changes.
 * - replace: the library becomes exactly the backup (device bookkeeping is kept).
 * - merge: adds what is missing. When a deck or card exists in both, the one updated last wins.
 *   Existing settings and existing review logs are never overwritten.
 */
export async function importBackup(backup: BackupFile, mode: ImportMode): Promise<void> {
  await db.transaction("rw", [db.decks, db.cards, db.reviewLogs, db.settings, db.exams], async () => {
    if (mode === "replace") {
      await Promise.all([db.decks.clear(), db.cards.clear(), db.reviewLogs.clear(), db.exams.clear()]);
      await db.settings.where("key").noneOf(BOOKKEEPING_KEYS as string[]).delete();
      await db.decks.bulkPut(backup.decks);
      await db.cards.bulkPut(backup.cards);
      await db.reviewLogs.bulkPut(backup.reviewLogs);
      await db.settings.bulkPut(backup.settings);
      await db.exams.bulkPut(backup.exams);
      await setSetting(SETTING_KEYS.lastExportAt, backup.exportedAt);
      return;
    }

    const [existingDecks, existingCards] = await Promise.all([db.decks.toArray(), db.cards.toArray()]);
    const deckUpdated = new Map(existingDecks.map((d) => [d.id, d.updatedAt]));
    const cardUpdated = new Map(existingCards.map((c) => [c.id, c.updatedAt]));
    await db.decks.bulkPut(backup.decks.filter((d) => (deckUpdated.get(d.id) ?? -Infinity) < d.updatedAt));
    await db.cards.bulkPut(backup.cards.filter((c) => (cardUpdated.get(c.id) ?? -Infinity) < c.updatedAt));

    const logIds = await existingKeys(db.reviewLogs);
    await db.reviewLogs.bulkPut(backup.reviewLogs.filter((l) => !logIds.has(l.id)));

    const settingKeys = await existingKeys(db.settings);
    await db.settings.bulkPut(backup.settings.filter((s) => !settingKeys.has(s.key)));

    const existingExams = await db.exams.toArray();
    const examUpdated = new Map(existingExams.map((e) => [e.id, e.updatedAt]));
    await db.exams.bulkPut(backup.exams.filter((e) => (examUpdated.get(e.id) ?? -Infinity) < e.updatedAt));
  });
}

// ---------- Clear all ----------

/** Delete everything: decks, cards, review history, exams and settings. Caller must confirm twice. */
export async function clearAllData(): Promise<void> {
  await db.transaction("rw", [db.decks, db.cards, db.reviewLogs, db.settings, db.exams], async () => {
    await Promise.all([
      db.decks.clear(),
      db.cards.clear(),
      db.reviewLogs.clear(),
      db.settings.clear(),
      db.exams.clear(),
    ]);
  });
}

// ---------- Backup nudge ----------

export type NudgeReason = "reviews" | "days";

export interface BackupStatus {
  lastExportAt?: number;
  nudge?: NudgeReason;
}

/** Decide whether to remind the user to back up. Never nudges an empty library. */
export async function getBackupStatus(now = Date.now()): Promise<BackupStatus> {
  const [lastExportAt, snoozedUntil, reminder, decks] = await Promise.all([
    getNumberSetting(SETTING_KEYS.lastExportAt),
    getNumberSetting(SETTING_KEYS.nudgeSnoozedUntil),
    getBooleanSetting(PREF_KEYS.backupReminder),
    db.decks.toArray(),
  ]);
  const status: BackupStatus = { lastExportAt };
  if (reminder === false || decks.length === 0 || (snoozedUntil ?? 0) > now) return status;

  const reviewsSince = await db.reviewLogs
    .where("reviewedAt")
    .above(lastExportAt ?? 0)
    .count();
  if (reviewsSince >= NUDGE_AFTER_REVIEWS) return { ...status, nudge: "reviews" };

  // With no export yet, count the days from the oldest deck.
  const since = lastExportAt ?? Math.min(...decks.map((d) => d.createdAt));
  if (now - since >= NUDGE_AFTER_DAYS * DAY_MS) return { ...status, nudge: "days" };
  return status;
}

export async function snoozeBackupNudge(now = Date.now()): Promise<void> {
  await setSetting(SETTING_KEYS.nudgeSnoozedUntil, now + NUDGE_SNOOZE_MS);
}
