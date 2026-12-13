import { useRef, useState } from "react";
import type { Card } from "../db/db";
import { PageDots } from "./PageDots";

interface Props {
  cards: Card[];
}

/**
 * Compact swipeable preview of a deck's cards, about a quarter of the screen tall so stats and the card list
 * stay in view. Tapping a card flips it between term and definition.
 */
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
    <section aria-label="Card preview" className="space-y-2.5">
      <div className="relative">
        <ul
          ref={track}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {cards.map((card) => {
            const isFlipped = flipped.has(card.id);
            return (
              <li key={card.id} className="flip-scene h-44 w-full shrink-0 snap-center snap-always">
                <button
                  type="button"
                  onClick={() => toggle(card.id)}
                  aria-label={isFlipped ? "Show term" : "Show definition"}
                  className="block size-full text-left"
                >
                  <span className="flip-inner block size-full" data-flipped={isFlipped}>
                    <span
                      aria-hidden={isFlipped}
                      className="flip-face glass-strong absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-feature px-6 py-5 text-center"
                    >
                      <span className="line-clamp-3 whitespace-pre-wrap break-words font-serif text-display">{card.front}</span>
                      <span className="num mt-2 text-label font-medium uppercase tracking-wider text-text-secondary">
                        Tap to flip
                      </span>
                    </span>
                    <span
                      aria-hidden={!isFlipped}
                      className="flip-face flip-face-back glass-strong absolute inset-0 flex overflow-y-auto rounded-feature px-6 py-5 text-center"
                    >
                      <span className="m-auto line-clamp-5 whitespace-pre-wrap break-words text-body">{card.back}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <PageDots count={cards.length} active={active} label="Card position" />
    </section>
  );
}
