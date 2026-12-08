import type { DeckRow } from "../data/deckRows";
import ScrollStack, { ScrollStackItem } from "./ScrollStack";
import { ChevronRightIcon } from "./icons";

interface Props {
  decks: DeckRow[];
  onOpenDeck: (deckId: string) => void;
  /** Keep the first three decks flat and pile the rest below them (Decks tab). */
  stack?: boolean;
  /** Viewport y where the pile fans out fully: the bottom of the sticky header. */
  stackTop?: number;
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

/** The tappable content of a deck card. */
function DeckCardButton({ deck, onOpenDeck }: { deck: DeckRow; onOpenDeck: (deckId: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpenDeck(deck.id)}
      className="flex min-h-20 w-full min-w-0 items-center gap-3 px-4 py-3.5 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block break-words text-h2 font-extrabold">{deck.name}</span>
        <span className="block text-body-sm text-text-secondary">{plural(deck.cardCount, "card")}</span>
        <span className="block text-caption text-text-tertiary">{studiedLabel(deck.lastStudiedAt)}</span>
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-icon-secondary" />
    </button>
  );
}

/** Deck list shared by Home (flat cards) and the Decks tab (flat top cards plus a pile below). */
export function DeckList({ decks, onOpenDeck, stack = false, stackTop = 0 }: Props) {
  if (!stack) {
    return (
      <ul className="space-y-3">
        {decks.map((d) => (
          <li key={d.id} className="rounded-card bg-surface shadow-card">
            <DeckCardButton deck={d} onOpenDeck={onOpenDeck} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ScrollStack flatCount={3} stackTop={stackTop}>
      {decks.map((d) => (
        <ScrollStackItem key={d.id} className="rounded-card bg-surface shadow-card">
          <DeckCardButton deck={d} onOpenDeck={onOpenDeck} />
        </ScrollStackItem>
      ))}
    </ScrollStack>
  );
}
