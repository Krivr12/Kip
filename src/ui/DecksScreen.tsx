import { useEffect, useState } from "react";
import { loadDeckRows, type DeckRow } from "../data/deckRows";
import { primaryButton } from "./buttons";
import { DeckList } from "./DeckList";
import { PlusIcon } from "./icons";

interface Props {
  onImport: () => void;
  onOpenDeck: (deckId: string) => void;
}

const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

/** Decks tab: every deck, most recently updated first. Search and sort arrive later. */
export function DecksScreen({ onImport, onOpenDeck }: Props) {
  const [decks, setDecks] = useState<DeckRow[] | null>(null);

  useEffect(() => {
    void loadDeckRows().then(setDecks);
  }, []);

  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <div className="flex items-center justify-between py-2">
          <h1 className="text-h1 font-bold">Your decks</h1>
          <button
            type="button"
            onClick={onImport}
            aria-label="Add a deck"
            className="flex size-11 items-center justify-center rounded-pill bg-action-primary text-action-primary-text"
          >
            <PlusIcon className="size-5" />
          </button>
        </div>
      </header>
      <main className="flex-1 px-inset pb-6">
        {decks === null ? null : decks.length === 0 ? (
          <div className="flex flex-col items-center rounded-feature bg-surface p-6 text-center shadow-card">
            <img src={assetUrl("kip-waving.png")} alt="" className="h-28" />
            <h2 className="mt-3 text-h3 font-semibold">Paste your first deck</h2>
            <p className="mt-1 text-body-sm text-text-secondary">Import from Quizlet, CSV, or just paste your notes.</p>
            <button type="button" onClick={onImport} className={`${primaryButton} mt-4 max-w-56`}>
              Import Deck
            </button>
          </div>
        ) : (
          <DeckList decks={decks} onOpenDeck={onOpenDeck} />
        )}
      </main>
    </div>
  );
}
