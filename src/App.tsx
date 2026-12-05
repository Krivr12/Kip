import { useCallback, useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { getBackupStatus, type BackupStatus } from "./data/backup";
import { db } from "./db/db";
import { BackupBanner } from "./ui/BackupBanner";
import { DataPanel } from "./ui/DataPanel";

/** Temporary shell. Real screens and the tab bar arrive in Milestone 4. */
export function App() {
  const [deckCount, setDeckCount] = useState<number | null>(null);
  const [backup, setBackup] = useState<BackupStatus>({});
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW();

  const refresh = useCallback(async () => {
    setDeckCount(await db.decks.count());
    setBackup(await getBackupStatus());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="pt-safe px-inset">
        <h1 className="py-4 text-h2 font-bold">Kip</h1>
      </header>

      <main className="flex-1 space-y-3 px-inset pb-6">
        {backup.nudge && <BackupBanner reason={backup.nudge} onChanged={refresh} />}

        <section className="rounded-card bg-surface p-4 shadow-card">
          <h2 className="text-h3 font-semibold">Setup complete</h2>
          <p className="mt-1 text-body text-text-secondary">
            Database ready{deckCount !== null ? ` · ${deckCount} decks` : ""}
            {offlineReady ? " · Works offline" : ""}
          </p>
        </section>

        <DataPanel lastExportAt={backup.lastExportAt} onChanged={refresh} />

        {needRefresh && (
          <button
            type="button"
            onClick={() => updateServiceWorker(true)}
            className="min-h-12 rounded-pill bg-action-primary px-5 text-body font-semibold text-action-primary-text"
          >
            Update available. Tap to refresh
          </button>
        )}
      </main>

      <nav
        aria-label="Main"
        className="pb-safe bg-surface text-caption font-medium text-nav-inactive"
      >
        <div className="flex h-16 items-center justify-center">Tab bar placeholder</div>
      </nav>
    </div>
  );
}
