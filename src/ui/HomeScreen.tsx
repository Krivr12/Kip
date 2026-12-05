import { useCallback, useEffect, useState } from "react";
import { getBackupStatus, type BackupStatus } from "../data/backup";
import { loadDeckRows, type DeckRow } from "../data/deckRows";
import { BackupBanner } from "./BackupBanner";
import { primaryButton } from "./buttons";
import { DeckList } from "./DeckList";
import { CalendarIcon, ChevronRightIcon, PlayIcon, SettingsIcon } from "./icons";

interface Props {
  onImport: () => void;
  onOpenDeck: (deckId: string) => void;
  onReview: (deckId: string) => void;
  onSeeAll: () => void;
  onOpenSettings: () => void;
  offlineReady: boolean;
}

const LATEST_DECKS = 4;

const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning!";
  if (h < 18) return "Good afternoon!";
  return "Good evening!";
}

/** Home: today's overview, the review action, an exam-plan placeholder and the latest decks. */
export function HomeScreen({ onImport, onOpenDeck, onReview, onSeeAll, onOpenSettings, offlineReady }: Props) {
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
  const firstDue = decks?.reduce<DeckRow | null>((best, d) => (d.dueCount > (best?.dueCount ?? 0) ? d : best), null);
  const hasDecks = decks !== null && decks.length > 0;

  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <div className="flex items-center justify-between py-2">
          <h1 className="text-h2 font-bold">Kip</h1>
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

        <section aria-label="Today">
          <h2 className="text-h1 font-bold">{greeting()}</h2>
          <p className="text-body-sm text-text-secondary">Keep going with your studies.</p>

          {totalDue > 0 && (
            <>
              <img src={assetUrl("kip-home.png")} alt="" className="mx-auto mt-2 w-full max-w-xs" />
              <p>
                <span className="text-display font-bold tabular-nums">{totalDue.toLocaleString()}</span>{" "}
                <span className="text-body-sm text-text-secondary">{totalDue === 1 ? "card due" : "cards due"}</span>
              </p>
              <button
                type="button"
                onClick={() => firstDue && onReview(firstDue.id)}
                className={`${primaryButton} mt-3 gap-2`}
              >
                <PlayIcon className="size-4" />
                Start Review
              </button>
            </>
          )}
        </section>

        {hasDecks && totalDue === 0 && (
          <section className="flex items-center gap-3 rounded-card bg-surface p-4 shadow-card">
            <img src={assetUrl("kip-sleeping.png")} alt="" className="size-16 shrink-0" />
            <div>
              <p className="text-body font-semibold">All done for today!</p>
              <p className="text-body-sm text-text-secondary">Sleep helps you remember.</p>
            </div>
          </section>
        )}

        {/* Placeholder: exam-based review plans are a future feature. */}
        <section
          aria-label="Exam review plan"
          className="flex items-center gap-3 rounded-card bg-surface px-4 py-3 shadow-card"
        >
          <CalendarIcon className="size-6 shrink-0 text-icon-secondary" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold">Exam review plan</p>
            <p className="text-body-sm text-text-secondary">Plan your reviews for upcoming exams. Coming soon.</p>
          </div>
        </section>

        <section aria-labelledby="decks-heading">
          <div className="flex items-center justify-between">
            <h2 id="decks-heading" className="text-h3 font-semibold">
              Your decks
            </h2>
            {hasDecks && (
              <button
                type="button"
                onClick={onSeeAll}
                className="-mr-2 flex min-h-11 items-center gap-1 px-2 text-body-sm font-medium text-text-secondary"
              >
                See all
                <ChevronRightIcon className="size-4" />
              </button>
            )}
          </div>
          {decks === null ? null : decks.length === 0 ? (
            <div className="mt-1 flex flex-col items-center rounded-feature bg-surface p-6 text-center shadow-card">
              <img src={assetUrl("kip-waving.png")} alt="" className="h-28" />
              <h3 className="mt-3 text-h3 font-semibold">Paste your first deck</h3>
              <p className="mt-1 text-body-sm text-text-secondary">
                Import from Quizlet, CSV, or just paste your notes.
                {offlineReady ? " Works offline." : ""}
              </p>
              <button type="button" onClick={onImport} className={`${primaryButton} mt-4 max-w-56`}>
                Import Deck
              </button>
            </div>
          ) : (
            <DeckList decks={decks.slice(0, LATEST_DECKS)} onOpenDeck={onOpenDeck} />
          )}
        </section>
      </main>
    </div>
  );
}
