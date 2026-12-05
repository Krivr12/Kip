import { useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { db } from "./db/db";

/** Blank shell used to verify install, offline, safe areas, and the database (Milestone 0). */
export function App() {
  const [deckCount, setDeckCount] = useState<number | null>(null);
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    db.decks.count().then(setDeckCount);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="pt-safe px-inset">
        <h1 className="py-4 text-h2 font-bold">Kip</h1>
      </header>

      <main className="flex-1 px-inset">
        <section className="rounded-card bg-surface p-4 shadow-card">
          <h2 className="text-h3 font-semibold">Setup complete</h2>
          <p className="mt-1 text-body text-text-secondary">
            Database ready{deckCount !== null ? ` · ${deckCount} decks` : ""}
            {offlineReady ? " · Works offline" : ""}
          </p>
        </section>

        {needRefresh && (
          <button
            type="button"
            onClick={() => updateServiceWorker(true)}
            className="mt-4 min-h-12 rounded-pill bg-action-primary px-5 text-body font-semibold text-action-primary-text"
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
