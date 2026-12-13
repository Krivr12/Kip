import { useCallback, useEffect, useState } from "react";
import { getBackupStatus, type BackupStatus } from "../data/backup";
import { loadDeckRows, type DeckRow } from "../data/deckRows";
import { loadExamRows, startOfDay, type ExamRow } from "../data/exams";
import { loadActivityDays, nextDueAt } from "../data/stats";
import type { Exam } from "../db/db";
import { BackupBanner } from "./BackupBanner";
import { iconButton, sectionTitle } from "./buttons";
import { DeckList } from "./DeckList";
import { ExamList, ExamsEmpty } from "./ExamList";
import { ExamSheet } from "./ExamSheet";
import { ChevronRightIcon, PlayIcon, PlusIcon, SettingsIcon } from "./icons";
import { ModeSheet } from "./ModeSheet";
import type { StudyMode } from "./studyModes";

interface Props {
  onReview: (deckId: string, mode?: StudyMode) => void;
  onOpenDeck: (deckId: string) => void;
  onOpenDecks: () => void;
  onImport: () => void;
  onOpenSettings: () => void;
}

const DAY_MS = 86_400_000;

function timeOfDay(): string {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

/** "today at 3:40 PM", "tomorrow at 8:00 AM", or "Mon, Dec 14". */
function dueLabel(ms: number, now = Date.now()): string {
  const days = Math.round((startOfDay(ms) - startOfDay(now)) / DAY_MS);
  const time = new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (days === 0) return `today at ${time}`;
  if (days === 1) return `tomorrow at ${time}`;
  return new Date(ms).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

/** Home: greeting, the next study action, this week, upcoming exams, and recent decks. */
export function HomeScreen({ onReview, onOpenDeck, onOpenDecks, onImport, onOpenSettings }: Props) {
  const [decks, setDecks] = useState<DeckRow[] | null>(null);
  const [backup, setBackup] = useState<BackupStatus>({});
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [activity, setActivity] = useState<Set<number>>(() => new Set());
  const [nextDue, setNextDue] = useState<number | undefined>();
  const [examSheet, setExamSheet] = useState<Exam | "new" | null>(null);
  const [modeSheet, setModeSheet] = useState(false);

  const today = new Date();
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
  const week = Array.from(
    { length: 7 },
    (_, i) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i),
  );
  const weekFrom = weekStart.getTime();
  const weekTo = week[6].getTime() + DAY_MS;

  const refresh = useCallback(async () => {
    const [rows, status, examRows, days, due] = await Promise.all([
      loadDeckRows(),
      getBackupStatus(),
      loadExamRows(),
      loadActivityDays(weekFrom, weekTo),
      nextDueAt(),
    ]);
    setDecks(rows);
    setBackup(status);
    setExams(examRows);
    setActivity(days);
    setNextDue(due);
  }, [weekFrom, weekTo]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const byRecent = [...(decks ?? [])].sort((a, b) => (b.lastStudiedAt ?? 0) - (a.lastStudiedAt ?? 0));
  // The hero continues the most recently studied deck that has cards due; otherwise everything is caught up.
  const heroDeck = byRecent.find((d) => d.dueCount > 0);
  const lastDeck = byRecent[0];
  const hasDecks = decks !== null && decks.length > 0;
  const upcoming = exams.filter((r) => r.daysLeft >= 0);
  const examDays = new Set(upcoming.map((r) => r.exam.date));

  return (
    <div className="screen-enter flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <div className="flex items-center justify-between py-1">
          <p className="font-serif text-[1.875rem] leading-none">Kip</p>
          <button type="button" onClick={onOpenSettings} aria-label="Settings" className={iconButton}>
            <SettingsIcon className="size-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-7 px-inset pt-4 pb-dock">
        <h1 className="font-serif text-greeting">
          Good <em className="italic">{timeOfDay()}</em>
        </h1>

        {backup.nudge && <BackupBanner reason={backup.nudge} onChanged={refresh} />}

        {decks !== null && (
          <section aria-label="Today">
            {heroDeck ? (
              <HeroDue deck={heroDeck} onStart={() => onReview(heroDeck.id)} />
            ) : hasDecks && lastDeck ? (
              <div className="glass-hero space-y-4 rounded-feature p-5">
                <div>
                  <h2 className="font-serif text-[2.125rem] leading-tight">All caught up</h2>
                  <p className="num mt-1.5 text-label text-hero-subtext">
                    {nextDue ? `Next card due ${dueLabel(nextDue)}` : "Nothing is scheduled yet"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModeSheet(true)}
                  className="tactile flex min-h-12 w-full items-center justify-center gap-2 rounded-pill bg-white text-body font-semibold text-ink"
                >
                  <PlayIcon className="size-3.5" />
                  Study anyway
                </button>
              </div>
            ) : (
              <div className="glass-hero space-y-4 rounded-feature p-5">
                <div>
                  <h2 className="font-serif text-[2.125rem] leading-tight">Make your first deck</h2>
                  <p className="mt-1.5 text-body-sm text-hero-subtext">Paste your notes or import a CSV from Quizlet.</p>
                </div>
                <button
                  type="button"
                  onClick={onImport}
                  className="tactile flex min-h-12 w-full items-center justify-center gap-2 rounded-pill bg-white text-body font-semibold text-ink"
                >
                  <PlusIcon className="size-4" />
                  Create a deck
                </button>
              </div>
            )}
          </section>
        )}

        <section aria-labelledby="week-heading" className="space-y-2.5">
          <div className="flex items-baseline justify-between px-0.5">
            <h2 id="week-heading" className={sectionTitle}>
              This week
            </h2>
            <p className="num text-label text-text-secondary">
              {today.toLocaleDateString(undefined, { month: "short", year: "numeric" })}
            </p>
          </div>
          <ol className="glass grid grid-cols-7 gap-1 rounded-card p-1.5">
            {week.map((d) => {
              const isToday = d.toDateString() === today.toDateString();
              const studied = activity.has(d.getTime());
              const exam = examDays.has(d.getTime());
              const label = [
                d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }),
                studied && "studied",
                exam && "exam",
              ]
                .filter(Boolean)
                .join(", ");
              return (
                <li
                  key={d.getTime()}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={label}
                  className={`flex min-h-15 flex-col items-center justify-center rounded-row ${
                    isToday ? "bg-action-primary text-action-primary-text" : ""
                  }`}
                >
                  <span aria-hidden="true" className={`text-label leading-none ${isToday ? "" : "text-text-secondary"}`}>
                    {d.toLocaleDateString(undefined, { weekday: "short" })}
                  </span>
                  <span aria-hidden="true" className="num mt-1 text-body-sm font-semibold leading-none">
                    {d.getDate()}
                  </span>
                  <span aria-hidden="true" className="mt-1.5 flex h-1.5 items-center gap-1">
                    {studied && (
                      <span className={`size-1.5 rounded-pill ${isToday ? "bg-action-primary-text" : "bg-text-secondary"}`} />
                    )}
                    {exam && <span className="size-1.5 rounded-pill bg-orange-dot" />}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby="exams-heading" className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 id="exams-heading" className={sectionTitle}>
              Exams
            </h2>
            <button
              type="button"
              onClick={() => setExamSheet("new")}
              className="tactile -mr-2 flex min-h-11 items-center px-2 text-body-sm font-semibold"
            >
              Add exam
            </button>
          </div>
          {upcoming.length === 0 ? (
            <ExamsEmpty onAdd={() => setExamSheet("new")} />
          ) : (
            <ExamList
              rows={upcoming.slice(0, 3)}
              onOpen={(row) => (row.exam.deckId && row.deckName ? onOpenDeck(row.exam.deckId) : setExamSheet(row.exam))}
              onEdit={(row) => setExamSheet(row.exam)}
            />
          )}
        </section>

        {hasDecks && (
          <section aria-labelledby="decks-heading" className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 id="decks-heading" className={sectionTitle}>
                Your decks
              </h2>
              <button
                type="button"
                onClick={onOpenDecks}
                className="tactile -mr-2 flex min-h-11 items-center gap-0.5 px-2 text-body-sm font-semibold text-text-secondary"
              >
                See all
                <ChevronRightIcon className="size-4" />
              </button>
            </div>
            <DeckList decks={byRecent.slice(0, 2)} onOpenDeck={onOpenDeck} />
          </section>
        )}
      </main>

      {examSheet && (
        <ExamSheet
          exam={examSheet === "new" ? undefined : examSheet}
          onClose={() => setExamSheet(null)}
          onSaved={() => void refresh()}
        />
      )}
      {modeSheet && lastDeck && (
        <ModeSheet
          onClose={() => setModeSheet(false)}
          onPick={(mode) => {
            setModeSheet(false);
            onReview(lastDeck.id, mode);
          }}
        />
      )}
    </div>
  );
}

/** Smoked-glass hero: the whole card starts a spaced review of the deck. */
function HeroDue({ deck, onStart }: { deck: DeckRow; onStart: () => void }) {
  const done = Math.max(0, deck.cardCount - deck.dueCount);
  const pct = deck.cardCount > 0 ? Math.round((done / deck.cardCount) * 100) : 0;
  return (
    <button type="button" onClick={onStart} className="tactile glass-hero block w-full rounded-feature p-5 text-left">
      <span className="flex items-center justify-between gap-3">
        <span className="text-body-sm text-hero-subtext">Continue where you left off</span>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-pill bg-white/15">
          <PlayIcon className="size-3.5" />
        </span>
      </span>
      <span className="mt-2 block truncate font-serif text-[2.125rem] leading-tight">{deck.name}</span>
      <span className="num mt-1 block text-label text-hero-subtext">
        {deck.cardCount.toLocaleString()} {deck.cardCount === 1 ? "card" : "cards"} · {deck.dueCount.toLocaleString()} due
      </span>
      <span
        role="progressbar"
        aria-label="Cards not due"
        aria-valuemin={0}
        aria-valuemax={deck.cardCount}
        aria-valuenow={done}
        className="mt-4 block h-1.5 overflow-hidden rounded-pill bg-white/20"
      >
        <span className="block h-full rounded-pill bg-white transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </span>
      <span className="num mt-2 flex justify-between text-label text-hero-subtext">
        <span>
          {done.toLocaleString()} of {deck.cardCount.toLocaleString()} done
        </span>
        <span>{pct}%</span>
      </span>
    </button>
  );
}
