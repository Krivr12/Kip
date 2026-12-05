import { useRef, useState } from "react";
import type { Card } from "../db/db";
import { PageDots } from "./PageDots";

interface Props {
  cards: Card[];
}

/** Swipeable preview of a deck's cards. Tapping a card flips it between term and definition. */
export function DeckCarousel({ cards }: Props) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [flipped, setFlipped] = useState<Set<string>>(() => new Set());

  function onScroll() {
    const el = track.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    setActive(Math.min(cards.length - 1, Math.max(0, Math.round(el.scrollLeft / (first.offsetWidth + gap)))));
  }

  function toggle(id: string) {
    setFlipped((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  return (
    <section aria-label="Card preview" className="space-y-3">
      <ul
        ref={track}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((card) => {
          const isFlipped = flipped.has(card.id);
          return (
            <li key={card.id} className="flip-scene h-80 w-full shrink-0 snap-center snap-always">
              <button
                type="button"
                onClick={() => toggle(card.id)}
                aria-label={isFlipped ? "Show term" : "Show definition"}
                className="block size-full text-left"
              >
                <span className="flip-inner block size-full" data-flipped={isFlipped}>
                  <span
                    aria-hidden={isFlipped}
                    className="flip-face absolute inset-0 flex overflow-y-auto rounded-feature bg-surface p-6 text-center shadow-card"
                  >
                    <span className="m-auto whitespace-pre-wrap break-words text-h2 font-semibold">{card.front}</span>
                  </span>
                  <span
                    aria-hidden={!isFlipped}
                    className="flip-face flip-face-back absolute inset-0 flex overflow-y-auto rounded-feature bg-surface p-6 text-center shadow-card"
                  >
                    <span className="m-auto whitespace-pre-wrap break-words text-h3 text-text-secondary">
                      {card.back}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <PageDots count={cards.length} active={active} label="Card position" />
    </section>
  );
}
