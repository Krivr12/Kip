import { useCallback, useEffect, useState } from "react";
import { getBackupStatus, type BackupStatus } from "../data/backup";
import { loadDeckRows, type DeckRow } from "../data/deckRows";
import { BackupBanner } from "./BackupBanner";
import { CalendarIcon, ChevronRightIcon, SettingsIcon } from "./icons";

interface Props {
  onReview: (deckId: string) => void;
  onOpenExams: () => void;
  onOpenSettings: () => void;
}

const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning!";
  if (h < 18) return "Good afternoon!";
  return "Good evening!";
}

/** Home: today's overview, the review action, the week, and upcoming exams. */
export function HomeScreen({ onReview, onOpenExams, onOpenSettings }: Props) {
  const [decks, setDecks] = useState<DeckRow[] | null>(null);
  const [backup, setBackup] = useState<BackupStatus>({});

  const refresh = useCallback(async () => {
    setDecks(await loadDeckRows());
    setBackup(await getBackupStatus());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const totalDue = decks?.reduce((sum, d) => sum + d.dueCount, 0) ?? 0;
  // The deck studied most recently; falls back to the most recently updated one.
  const lastDeck = decks?.reduce<DeckRow | null>(
    (best, d) => (best === null || (d.lastStudiedAt ?? 0) > (best.lastStudiedAt ?? 0) ? d : best),
    null,
  );
  const doneCount = lastDeck ? Math.max(0, lastDeck.cardCount - lastDeck.dueCount) : 0;
  const donePct = lastDeck && lastDeck.cardCount > 0 ? (doneCount / lastDeck.cardCount) * 100 : 0;

  const today = new Date();
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
  const week = Array.from({ length: 7 }, (_, i) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i));
  const hasDecks = decks !== null && decks.length > 0;

  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <div className="flex items-center justify-between py-2">
          <p className="text-h2 font-bold">Kip</p>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="-mr-3 flex size-11 items-center justify-center rounded-pill text-icon-primary"
          >
            <SettingsIcon className="size-[22px]" />
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-4 px-inset pb-6">
        {backup.nudge && <BackupBanner reason={backup.nudge} onChanged={refresh} />}

        <section aria-label="Today" className="pt-2">
          <div className="flex items-end gap-3">
            <h1 className="flex-1 pb-1 text-display font-extrabold leading-tight">{greeting()}</h1>
            {lastDeck && (
              <img
                src={assetUrl("kip-peeking.png")}
                alt=""
                width={969}
                height={552}
                decoding="async"
                className="pointer-events-none relative z-10 -mb-1 mr-6 block h-auto w-[40%] max-w-44 shrink-0 select-none"
              />
            )}
          </div>

          {lastDeck && (
            <div className="mt-0">
              <button
                type="button"
                onClick={() => onReview(lastDeck.id)}
                className="relative block w-full rounded-feature bg-action-primary p-5 text-left text-action-primary-text shadow-floating"
              >
                <span className="block text-body-sm opacity-80">Continue where you left off</span>
                <span className="mt-1 block truncate text-h1 font-bold">{lastDeck.name}</span>
                <span className="mt-1 block text-body-sm opacity-80">
                  {lastDeck.cardCount.toLocaleString()} {lastDeck.cardCount === 1 ? "card" : "cards"} ·{" "}
                  {lastDeck.dueCount.toLocaleString()} due
                </span>
                <span
                  role="progressbar"
                  aria-label="Cards done today"
                  aria-valuemin={0}
                  aria-valuemax={lastDeck.cardCount}
                  aria-valuenow={doneCount}
                  className="mt-4 block h-2 overflow-hidden rounded-pill bg-action-primary-text/20"
                >
                  <span className="block h-full rounded-pill bg-action-primary-text" style={{ width: `${donePct}%` }} />
                </span>
                <span className="mt-2 block text-body-sm opacity-80">
                  {doneCount.toLocaleString()} of {lastDeck.cardCount.toLocaleString()} done
                </span>
              </button>
            </div>
          )}
        </section>

        <section aria-labelledby="week-heading" className="pt-2">
          <div className="flex items-baseline justify-between">
            <h2 id="week-heading" className="text-h3 font-semibold">
              This week
            </h2>
            <p className="text-body-sm text-text-secondary">
              {today.toLocaleDateString(undefined, { month: "short", year: "numeric" })}
            </p>
          </div>
          <ol className="mt-3 grid grid-cols-7 gap-1.5">
            {week.map((d) => {
              const isToday = d.toDateString() === today.toDateString();
              return (
                <li
                  key={d.getTime()}
                  aria-current={isToday ? "date" : undefined}
                  className={`flex flex-col items-center rounded-card py-3 shadow-card ${
                    isToday ? "bg-action-primary text-action-primary-text" : "bg-surface"
                  }`}
                >
                  <span className={`text-caption ${isToday ? "" : "text-text-secondary"}`}>
                    {d.toLocaleDateString(undefined, { weekday: "short" })}
                  </span>
                  <span className="text-h3 font-bold tabular-nums">{d.getDate()}</span>
                </li>
              );
            })}
          </ol>
        </section>

        {hasDecks && totalDue === 0 && (
          <section className="flex items-center gap-3 rounded-card bg-surface p-4 shadow-card">
            <img src={assetUrl("kip-sleeping.png")} alt="" width={480} height={480} decoding="async" className="size-16 shrink-0" />
            <div>
              <p className="text-body font-semibold">All done for today!</p>
              <p className="text-body-sm text-text-secondary">Sleep helps you remember.</p>
            </div>
          </section>
        )}

        <section aria-labelledby="exams-heading">
          <div className="flex items-center justify-between">
            <h2 id="exams-heading" className="text-h3 font-semibold">
              Exams
            </h2>
            <button
              type="button"
              onClick={onOpenExams}
              className="-mr-2 flex min-h-11 items-center gap-1 px-2 text-body-sm font-medium text-text-secondary"
            >
              Add exam
              <ChevronRightIcon className="size-4" />
            </button>
          </div>
          {/* No exam data exists yet, so the section shows an empty state in the same card style as an exam row. */}
          <div className="mt-3 flex items-center gap-3 rounded-card bg-surface p-4 shadow-card">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-card bg-surface-secondary">
              <CalendarIcon className="size-5 text-icon-secondary" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body font-semibold">No exams yet</p>
              <p className="text-body-sm text-text-secondary">Add an exam date to plan your reviews.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
