import { useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { BackButton } from "./ui/BackButton";
import { primaryButton, secondaryButton } from "./ui/buttons";
import { DeckScreen } from "./ui/DeckScreen";
import { HomeScreen } from "./ui/HomeScreen";
import { ImportScreen } from "./ui/ImportScreen";

/** Simple in-memory navigation. Replaced by the tab bar and real screens in Milestone 4. */
type View =
  | { name: "home" }
  | { name: "import" }
  | { name: "deck"; deckId: string }
  | { name: "review"; deckId: string };

export function App() {
  const [view, setView] = useState<View>({ name: "home" });
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW();

  const home = () => setView({ name: "home" });

  if (view.name === "import") {
    return <ImportScreen onBack={home} onCreated={(deckId) => setView({ name: "review", deckId })} />;
  }

  if (view.name === "deck") {
    return (
      <DeckScreen
        deckId={view.deckId}
        onBack={home}
        onStudy={() => setView({ name: "review", deckId: view.deckId })}
      />
    );
  }

  if (view.name === "review") {
    // Placeholder until the review session exists (Milestone 3).
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        <header className="pt-safe px-inset">
          <div className="flex items-center gap-2 py-2">
            <BackButton onClick={home} />
            <h1 className="text-h2 font-bold">Review</h1>
          </div>
        </header>
        <main className="flex-1 space-y-3 px-inset">
          <p className="rounded-card bg-surface p-4 text-body shadow-card">
            Your deck is saved. The review session arrives in the next milestone.
          </p>
          <button type="button" onClick={() => setView({ name: "deck", deckId: view.deckId })} className={primaryButton}>
            Open deck
          </button>
          <button type="button" onClick={home} className={secondaryButton}>
            Home
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="pt-safe px-inset">
        <h1 className="py-4 text-h2 font-bold">Kip</h1>
      </header>

      <HomeScreen
        onImport={() => setView({ name: "import" })}
        onOpenDeck={(deckId) => setView({ name: "deck", deckId })}
        offlineReady={offlineReady}
      />

      {needRefresh && (
        <div className="px-inset pb-4">
          <button
            type="button"
            onClick={() => updateServiceWorker(true)}
            className="min-h-12 rounded-pill bg-action-primary px-5 text-body font-semibold text-action-primary-text"
          >
            Update available. Tap to refresh
          </button>
        </div>
      )}

      <nav aria-label="Main" className="pb-safe bg-surface text-caption font-medium text-nav-inactive">
        <div className="flex h-16 items-center justify-center">Tab bar placeholder</div>
      </nav>
    </div>
  );
}
