import { useEffect, useRef, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { DeckScreen } from "./ui/DeckScreen";
import { DecksScreen } from "./ui/DecksScreen";
import { ExamsScreen } from "./ui/ExamsScreen";
import { HomeScreen } from "./ui/HomeScreen";
import { ImportScreen } from "./ui/ImportScreen";
import { ReviewScreen } from "./ui/ReviewScreen";
import { SettingsScreen } from "./ui/SettingsScreen";
import { StatsScreen } from "./ui/StatsScreen";
import { TabBar, type Tab } from "./ui/TabBar";

/** A full-screen flow opened over a tab. Going back returns to that tab. */
type Overlay = { name: "import" } | { name: "deck"; deckId: string } | { name: "review"; deckId: string };

const TAB_TITLES: Record<Tab, string> = { home: "Kip", decks: "Decks", exams: "Exams", stats: "Stats", settings: "Settings" };

/** Window title for the screen being shown. */
function screenTitle(tab: Tab, overlay: Overlay | null): string {
  if (overlay?.name === "import") return "Create a deck · Kip";
  if (overlay?.name === "deck") return "Deck · Kip";
  if (overlay?.name === "review") return "Review · Kip";
  return tab === "home" ? "Kip" : `${TAB_TITLES[tab]} · Kip`;
}

/** Simple in-memory navigation: one active tab, plus an optional full-screen flow on top. */
export function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  // Screens swap without a page load, so tell assistive tech: set the window title and move focus to the new
  // screen's heading. Skipped on the first render so the app does not steal focus when it opens.
  const firstRender = useRef(true);
  useEffect(() => {
    document.title = screenTitle(tab, overlay);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const heading = document.querySelector<HTMLElement>("h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [tab, overlay]);

  const close = () => setOverlay(null);
  const openDeck = (deckId: string) => setOverlay({ name: "deck", deckId });
  const openReview = (deckId: string) => setOverlay({ name: "review", deckId });
  const openImport = () => setOverlay({ name: "import" });

  if (overlay?.name === "import") {
    return <ImportScreen onBack={close} onCreated={openReview} />;
  }
  if (overlay?.name === "deck") {
    return <DeckScreen deckId={overlay.deckId} onBack={close} onStudy={() => openReview(overlay.deckId)} />;
  }
  if (overlay?.name === "review") {
    return <ReviewScreen deckId={overlay.deckId} onExit={() => openDeck(overlay.deckId)} />;
  }

  // The Decks tab is a fixed shell: only its list scrolls, so the title, search, and navbar stay in place.
  const fixedShell = tab === "decks";

  return (
    <div className={`flex flex-col bg-background ${fixedShell ? "h-dvh overflow-hidden" : "min-h-dvh"}`}>
      {tab === "home" && (
        <HomeScreen
          onReview={openReview}
          onOpenExams={() => setTab("exams")}
          onOpenSettings={() => setTab("settings")}
        />
      )}
      {tab === "decks" && <DecksScreen onImport={openImport} onOpenDeck={openDeck} />}
      {tab === "exams" && <ExamsScreen />}
      {tab === "stats" && <StatsScreen />}
      {tab === "settings" && <SettingsScreen />}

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
      <TabBar active={tab} onSelect={setTab} onImport={openImport} />
    </div>
  );
}
