import { useCallback, useEffect, useState } from "react";
import { getBackupStatus, type BackupStatus } from "../data/backup";
import { buildQueue, getReviewLimits } from "../data/review";
import { db } from "../db/db";
import { BackupBanner } from "./BackupBanner";
import { primaryButton, secondaryButton } from "./buttons";
import { DataPanel } from "./DataPanel";
import { BookOpenIcon, ChevronRightIcon, PlayIcon } from "./icons";

interface Props {
  onImport: () => void;
  onOpenDeck: (deckId: string) => void;
  onReview: (deckId: string) => void;
  offlineReady: boolean;
}

interface DeckRow {
  id: string;
  name: string;
  cardCount: number;
  dueCount: number;
}

const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning!";
  if (h < 18) return "Good afternoon!";
  return "Good evening!";
}

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

/** Home. The tab bar, stats and settings arrive in Milestone 4. */
export function HomeScreen({ onImport, onOpenDeck, onReview, offlineReady }: Props) {
  const [decks, setDecks] = useState<DeckRow[] | null>(null);
  const [backup, setBackup] = useState<BackupStatus>({});

  const refresh = useCallback(async () => {
    const [list, limits] = await Promise.all([db.decks.orderBy("updatedAt").reverse().toArray(), getReviewLimits()]);
    const now = Date.now();
    const rows = await Promise.all(
      list.map(async (d) => ({
        id: d.id,
        name: d.name,
        cardCount: await db.cards.where("deckId").equals(d.id).count(),
        // Same queue the review screen builds, so the count matches what the user will see.
        dueCount: (await buildQueue(d.id, limits, now)).length,
      })),
    );
    setDecks(rows);
    setBackup(await getBackupStatus());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const totalDue = decks?.reduce((sum, d) => sum + d.dueCount, 0) ?? 0;
  const firstDue = decks?.reduce<DeckRow | null>((best, d) => (d.dueCount > (best?.dueCount ?? 0) ? d : best), null);

  return (
    <main className="flex-1 space-y-4 px-inset pb-6">
      {backup.nudge && <BackupBanner reason={backup.nudge} onChanged={refresh} />}

      <section aria-label="Today">
        <h2 className="text-h1 font-bold">{greeting()}</h2>
        <p className="text-body-sm text-text-secondary">Keep going with your studies.</p>

        {totalDue > 0 && (
          <>
            <img src={assetUrl("kip-reading.png")} alt="" className="mx-auto mt-4 h-36" />
            <p className="mt-2">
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

      {decks !== null && decks.length > 0 && totalDue === 0 && (
        <section className="flex items-center gap-3 rounded-card bg-surface p-4 shadow-card">
          <img src={assetUrl("kip-sleeping.png")} alt="" className="size-16 shrink-0" />
          <div>
            <p className="text-body font-semibold">All done for today!</p>
            <p className="text-body-sm text-text-secondary">Sleep helps you remember.</p>
          </div>
        </section>
      )}

      <section aria-labelledby="decks-heading">
        <h2 id="decks-heading" className="text-h3 font-semibold">
          Your decks
        </h2>
        {decks === null ? null : decks.length === 0 ? (
          <div className="mt-3 flex flex-col items-center rounded-feature bg-surface p-6 text-center shadow-card">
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
          <>
            <ul className="mt-2 space-y-2">
              {decks.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => onOpenDeck(d.id)}
                    className="flex min-h-16 w-full items-center gap-3 rounded-card bg-surface px-4 py-3 text-left shadow-card"
                  >
                    <BookOpenIcon className="size-6 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-body font-semibold">{d.name}</span>
                      <span className="block text-body-sm text-text-secondary">
                        {plural(d.cardCount, "card")} · {d.dueCount.toLocaleString()} due
                      </span>
                    </span>
                    <ChevronRightIcon className="size-5 shrink-0 text-icon-secondary" />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={onImport} className={`${secondaryButton} mt-3`}>
              Paste a deck
            </button>
          </>
        )}
      </section>

      <DataPanel lastExportAt={backup.lastExportAt} onChanged={refresh} />
    </main>
  );
}
