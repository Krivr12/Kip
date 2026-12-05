import { useCallback, useEffect, useState } from "react";
import { db, type Card, type Deck } from "../db/db";
import { BackButton } from "./BackButton";
import { CardSheet } from "./CardSheet";
import { primaryButton, secondaryButton } from "./buttons";
import { DeckCarousel } from "./DeckCarousel";
import { DeckStats } from "./DeckStats";
import { MoreIcon, PlayIcon } from "./icons";

interface Props {
  deckId: string;
  onBack: () => void;
  onStudy: () => void;
}

const PAGE = 100;
const CAROUSEL_MAX = 20;

const formatDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

/** Deck detail: card carousel, title, stats, full card list, and a floating Study Deck button. */
export function DeckScreen({ deckId, onBack, onStudy }: Props) {
  const [deck, setDeck] = useState<Deck | null | undefined>(undefined);
  const [cards, setCards] = useState<Card[]>([]);
  const [visible, setVisible] = useState(PAGE);
  const [editing, setEditing] = useState<Card | "new" | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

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
        <div className="flex items-center justify-between py-2">
          <BackButton onClick={onBack} />
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="More options"
              aria-expanded={menuOpen}
              className="-mr-3 flex size-11 items-center justify-center rounded-pill text-icon-primary"
            >
              <MoreIcon className="size-5" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <p
                  role="status"
                  className="popover-in absolute top-full right-0 z-50 mt-1 w-56 rounded-card bg-surface px-4 py-3 text-body-sm font-medium shadow-floating"
                >
                  Functions will be added in the future
                </p>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 space-y-5 px-inset pb-32">
        {cards.length > 0 && <DeckCarousel key={deckId} cards={cards.slice(0, CAROUSEL_MAX)} />}

        <div>
          <h1 className="break-words text-h1 font-bold">{deck?.name ?? ""}</h1>
          <p className="text-body-sm text-text-secondary">
            {deck ? `Created ${formatDate(deck.createdAt)} · ` : ""}
            {cards.length.toLocaleString()} {cards.length === 1 ? "card" : "cards"}
          </p>
        </div>

        {cards.length > 0 && <DeckStats cards={cards} />}

        <section aria-label="All cards" className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-h3 font-semibold">Cards</h2>
            <button
              type="button"
              onClick={() => setEditing("new")}
              className="-mr-3 flex min-h-11 items-center rounded-pill px-3 text-body-sm font-semibold"
            >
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
        </section>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-inset pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onStudy}
          disabled={cards.length === 0}
          className={`${primaryButton} pointer-events-auto gap-2 shadow-floating`}
        >
          <PlayIcon className="size-4" />
          Study Deck
        </button>
      </div>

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
