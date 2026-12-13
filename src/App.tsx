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
import type { StudyMode } from "./ui/studyModes";
import { TabBar, type Tab } from "./ui/TabBar";
import { primaryButton } from "./ui/buttons";

/** A full-screen flow opened over a tab. Going back returns to that tab. The dock is hidden while one is open. */
type Overlay =
  | { name: "import" }
  | { name: "deck"; deckId: string }
  | { name: "review"; deckId: string; mode: StudyMode };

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
    window.scrollTo(0, 0);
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
  const openReview = (deckId: string, mode: StudyMode = "spaced") => setOverlay({ name: "review", deckId, mode });
  const openImport = () => setOverlay({ name: "import" });

  if (overlay?.name === "import") {
    return <ImportScreen onBack={close} onCreated={(deckId) => openReview(deckId)} />;
  }
  if (overlay?.name === "deck") {
    return (
      <DeckScreen
        key={overlay.deckId}
        deckId={overlay.deckId}
        onBack={close}
        onStudy={(mode) => openReview(overlay.deckId, mode)}
        onOpenDeck={openDeck}
      />
    );
  }
  if (overlay?.name === "review") {
    return (
      <ReviewScreen
        key={`${overlay.deckId}:${overlay.mode}`}
        deckId={overlay.deckId}
        mode={overlay.mode}
        onExit={() => openDeck(overlay.deckId)}
      />
    );
  }

  // Settings is a full-focus screen: no dock (agent-docs/DESIGN.md §5).
  const showDock = tab !== "settings";

  return (
    <div className="flex min-h-dvh flex-col">
      {tab === "home" && (
        <HomeScreen
          onReview={openReview}
          onOpenDeck={openDeck}
          onOpenDecks={() => setTab("decks")}
          onImport={openImport}
          onOpenSettings={() => setTab("settings")}
        />
      )}
      {tab === "decks" && <DecksScreen onImport={openImport} onOpenDeck={openDeck} />}
      {tab === "exams" && <ExamsScreen onOpenDeck={openDeck} />}
      {tab === "stats" && <StatsScreen />}
      {tab === "settings" && <SettingsScreen onBack={() => setTab("home")} />}
      {needRefresh && (
        <div className="fixed inset-x-0 top-0 z-40 mx-auto max-w-120 px-inset pt-safe">
          <button type="button" onClick={() => updateServiceWorker(true)} className={primaryButton}>
            Update available. Tap to refresh
          </button>
        </div>
      )}
      {showDock && <TabBar active={tab} onSelect={setTab} onImport={openImport} />}
    </div>
  );
}
