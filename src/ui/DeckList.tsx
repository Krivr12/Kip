import type { DeckRow } from "../data/deckRows";
import { BookOpenIcon, ChevronRightIcon } from "./icons";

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

/** Deck rows shared by Home (latest four) and the Decks tab (all). */
export function DeckList({ decks, onOpenDeck }: Props) {
  return (
    <ul className="space-y-2">
      {decks.map((d) => (
        <li key={d.id} className="flex items-center rounded-card bg-surface shadow-card">
          <button
            type="button"
            onClick={() => onOpenDeck(d.id)}
            className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left"
          >
            <BookOpenIcon className="size-6 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block break-words text-body font-semibold">{d.name}</span>
              <span className="block text-body-sm text-text-secondary">
                {plural(d.cardCount, "card")} · {d.dueCount.toLocaleString()} due
              </span>
              <span className="block text-caption text-text-secondary">{studiedLabel(d.lastStudiedAt)}</span>
            </span>
          </button>
          <ChevronRightIcon className="mr-4 size-5 shrink-0 text-icon-secondary" />
        </li>
      ))}
    </ul>
  );
}
