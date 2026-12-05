import type { DeckRow } from "../data/deckRows";
import { BookOpenIcon, ChevronRightIcon } from "./icons";

interface Props {
  decks: DeckRow[];
  onOpenDeck: (deckId: string) => void;
}

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

/** Deck rows shared by Home (latest four) and the Decks tab (all). */
export function DeckList({ decks, onOpenDeck }: Props) {
  return (
    <ul className="space-y-2">
      {decks.map((d) => (
        <li key={d.id}>
          <button
            type="button"
            onClick={() => onOpenDeck(d.id)}
            className="flex min-h-16 w-full items-center gap-3 rounded-card bg-surface px-4 py-3 text-left shadow-card"
          >
            <BookOpenIcon className="size-6 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block break-words text-body font-semibold">{d.name}</span>
              <span className="block text-body-sm text-text-secondary">
                {plural(d.cardCount, "card")} · {d.dueCount.toLocaleString()} due
              </span>
            </span>
            <ChevronRightIcon className="size-5 shrink-0 text-icon-secondary" />
          </button>
        </li>
      ))}
    </ul>
  );
}
