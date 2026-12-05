import { useCallback, useEffect, useState } from "react";
import { db, type Card, type Deck } from "../db/db";
import { BackButton } from "./BackButton";
import { CardSheet } from "./CardSheet";
import { primaryButton, secondaryButton } from "./buttons";
import { PlayIcon } from "./icons";

interface Props {
  deckId: string;
  onBack: () => void;
  onStudy: () => void;
}

const PAGE = 100;

/** Minimal deck view: card list with add, edit and delete. The full deck detail screen is Milestone 4. */
export function DeckScreen({ deckId, onBack, onStudy }: Props) {
  const [deck, setDeck] = useState<Deck | null | undefined>(undefined);
  const [cards, setCards] = useState<Card[]>([]);
  const [visible, setVisible] = useState(PAGE);
  const [editing, setEditing] = useState<Card | "new" | null>(null);

  const load = useCallback(async () => {
    const [d, list] = await Promise.all([db.decks.get(deckId), db.cards.where("deckId").equals(deckId).toArray()]);
    list.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
    setDeck(d ?? null);
    setCards(list);
  }, [deckId]);

  useEffect(() => {
    void load();
  }, [load]);

  const closeSheet = useCallback(() => setEditing(null), []);

  if (deck === null) {
    return (
      <div className="pt-safe px-inset">
        <BackButton onClick={onBack} />
        <p className="py-4 text-body">This deck no longer exists.</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="pt-safe px-inset">
        <div className="flex items-center gap-2 py-2">
          <BackButton onClick={onBack} />
          <div className="min-w-0">
            <h1 className="break-words text-h1 font-bold">{deck?.name ?? ""}</h1>
            <p className="text-body-sm text-text-secondary">
              {cards.length.toLocaleString()} {cards.length === 1 ? "card" : "cards"}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 space-y-4 px-inset pb-6">
        <div className="flex gap-2">
          <button type="button" onClick={onStudy} disabled={cards.length === 0} className={`${primaryButton} gap-2`}>
            <PlayIcon className="size-4" />
            Study
          </button>
          <button type="button" onClick={() => setEditing("new")} className={secondaryButton}>
            Add card
          </button>
        </div>

        {cards.length === 0 ? (
          <p className="rounded-card bg-surface p-4 text-body text-text-secondary shadow-card">
            No cards yet. Add your first one.
          </p>
        ) : (
          <ul className="space-y-2">
            {cards.slice(0, visible).map((card) => (
              <li key={card.id}>
                <button
                  type="button"
                  onClick={() => setEditing(card)}
                  aria-label={`Edit card: ${card.front.slice(0, 60)}`}
                  className="block min-h-14 w-full rounded-row bg-surface p-3 text-left shadow-card"
                >
                  <span className="line-clamp-2 break-words text-body font-semibold">{card.front}</span>
                  <span className="mt-1 line-clamp-2 block break-words text-body-sm text-text-secondary">{card.back}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {cards.length > visible && (
          <button type="button" onClick={() => setVisible((v) => v + PAGE)} className={secondaryButton}>
            Show more
          </button>
        )}
      </main>

      {editing && (
        <CardSheet
          deckId={deckId}
          card={editing === "new" ? undefined : editing}
          onClose={closeSheet}
          onSaved={load}
        />
      )}
    </div>
  );
}
