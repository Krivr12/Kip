import type { DeckRow } from "../data/deckRows";
import { ChevronRightIcon } from "./icons";

interface Props {
  decks: DeckRow[];
  onOpenDeck: (deckId: string) => void;
}

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

/** "Studied today", "Studied yesterday", "Studied 3d ago", or "Not studied yet" (by local calendar day). */
export function studiedLabel(lastStudiedAt: number | undefined, now = Date.now()): string {
  if (lastStudiedAt === undefined) return "Not studied yet";
  const day = (ms: number) => {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const days = Math.max(0, Math.round((day(now) - day(lastStudiedAt)) / 86_400_000));
  if (days === 0) return "Studied today";
  if (days === 1) return "Studied yesterday";
  return `Studied ${days}d ago`;
}

/** Frosted deck rows, shared by Home (top two) and the Decks tab (agent-docs/DESIGN.md §7). */
export function DeckList({ decks, onOpenDeck }: Props) {
  return (
    <ul className="space-y-2.5">
      {decks.map((deck) => (
        <li key={deck.id}>
          <button
            type="button"
            onClick={() => onOpenDeck(deck.id)}
            className="tactile glass flex min-h-18 w-full min-w-0 items-center gap-3 rounded-card px-4 py-3.5 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block break-words font-serif text-section">{deck.name}</span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-label text-text-secondary">
                <span className="num">{plural(deck.cardCount, "card")}</span>
                {deck.dueCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="num">{deck.dueCount.toLocaleString()} due</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{studiedLabel(deck.lastStudiedAt)}</span>
              </span>
            </span>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-pill">
              <ChevronRightIcon className="size-4 text-icon-primary" />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
