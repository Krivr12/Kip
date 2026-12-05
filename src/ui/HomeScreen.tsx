import { useCallback, useEffect, useState } from "react";
import { getBackupStatus, type BackupStatus } from "../data/backup";
import { db } from "../db/db";
import { BackupBanner } from "./BackupBanner";
import { primaryButton } from "./buttons";
import { DataPanel } from "./DataPanel";

interface Props {
  onImport: () => void;
  onOpenDeck: (deckId: string) => void;
  offlineReady: boolean;
}

interface DeckRow {
  id: string;
  name: string;
  cardCount: number;
}

/** Temporary home. The real Home, Decks list and Settings arrive in Milestone 4. */
export function HomeScreen({ onImport, onOpenDeck, offlineReady }: Props) {
  const [decks, setDecks] = useState<DeckRow[] | null>(null);
  const [backup, setBackup] = useState<BackupStatus>({});

  const refresh = useCallback(async () => {
    const list = await db.decks.orderBy("updatedAt").reverse().toArray();
    const rows = await Promise.all(
      list.map(async (d) => ({ id: d.id, name: d.name, cardCount: await db.cards.where("deckId").equals(d.id).count() })),
    );
    setDecks(rows);
    setBackup(await getBackupStatus());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <main className="flex-1 space-y-3 px-inset pb-6">
      {backup.nudge && <BackupBanner reason={backup.nudge} onChanged={refresh} />}

      <button type="button" onClick={onImport} className={primaryButton}>
        Paste a deck
      </button>

      <section aria-labelledby="decks-heading" className="rounded-card bg-surface p-4 shadow-card">
        <h2 id="decks-heading" className="text-h3 font-semibold">
          Your decks
        </h2>
        {decks === null ? null : decks.length === 0 ? (
          <p className="mt-1 text-body text-text-secondary">
            No decks yet. Paste a Quizlet export, a CSV or a list of terms to start.
            {offlineReady ? " Works offline." : ""}
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {decks.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => onOpenDeck(d.id)}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-row bg-surface-secondary px-4 text-left"
                >
                  <span className="min-w-0 break-words text-body font-semibold">{d.name}</span>
                  <span className="shrink-0 text-body-sm text-text-secondary">
                    {d.cardCount.toLocaleString()} {d.cardCount === 1 ? "card" : "cards"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <DataPanel lastExportAt={backup.lastExportAt} onChanged={refresh} />
    </main>
  );
}
