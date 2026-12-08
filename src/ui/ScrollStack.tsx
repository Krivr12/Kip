import { Children, Fragment, isValidElement, useLayoutEffect, useRef, type ReactNode } from "react";

interface ScrollStackProps {
  children?: ReactNode;
  className?: string;
  /** How many cards stay flat at the top of the list. The rest form a pile below them. */
  flatCount?: number;
  /** Viewport y (px) where the pile is fully fanned out. Usually the bottom of the sticky header. */
  stackTop?: number;
  /** How far each pile card's lower edge shows below the card above it, in px, while the pile is collapsed. */
  peek?: number;
  /** How far each collapsed pile card sits behind the one above it, in px. */
  depth?: number;
  /** Tilt of collapsed pile cards around their top edge, in degrees. Fades out as the pile fans out. */
  tilt?: number;
}

const GAP = 12;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Smoothstep: the fan-out starts and ends gently, so there is no jolt at either end. */
const smooth = (t: number) => t * t * (3 - 2 * t);

/** A card in the list. Give it its own background, radius, and shadow through className. */
export const ScrollStackItem = ({ children, className = "" }: { children?: ReactNode; className?: string }) => (
  <div className={className}>{children}</div>
);

/**
 * Flat cards on top, then a pile of the remaining cards. The pile starts collapsed: the top card lies flat, and the
 * cards under it are offset, pushed back, and tilted, so their lower edges show. As the pile scrolls up toward
 * `stackTop`, it fans out into a normal list. The fan-out follows the scroll position. One scroll listener writes
 * transforms once per frame, and React does not re-render during scroll. The pile reserves the height of the full
 * list, so the page scrolls to the end of the decks.
 */
const ScrollStack = ({
  children,
  className = "",
  flatCount = 3,
  stackTop = 0,
  peek = 18,
  depth = 18,
  tilt = 10,
}: ScrollStackProps) => {
  const items = Children.toArray(children);
  // A pile of one card would look like a flat card, so only split when at least two cards are left over.
  const split = items.length > flatCount + 1 ? flatCount : items.length;
  const flat = items.slice(0, split);
  const pile = items.slice(split);
  const key = (child: ReactNode, i: number) => (isValidElement(child) ? (child.key ?? i) : i);

  const pileRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useLayoutEffect(() => {
    const wrap = pileRef.current;
    if (!wrap || pile.length === 0) return undefined;
    const cards = cardRefs.current.slice(0, pile.length) as HTMLDivElement[];
    if (cards.some((c) => !c)) return undefined;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    /** Fully fanned-out top offset of each card, measured on layout changes. */
    let expanded: number[] = [];

    /** Layout pass: measure the cards and reserve the height of the full list. Runs on resize, not on scroll. */
    const measure = () => {
      let y = 0;
      expanded = cards.map((card) => {
        const top = y;
        y += card.offsetHeight + GAP;
        return top;
      });
      wrap.style.height = `${Math.max(0, y - GAP)}px`;
      wrap.style.perspectiveOrigin = `50% ${cards[0].offsetHeight / 2}px`;
      update();
    };

    /** Paint pass: read the pile position, then write transforms. Does not change layout. */
    const update = () => {
      frame = 0;
      const top = wrap.getBoundingClientRect().top;
      // The fan-out starts when the pile reaches the middle of the screen and finishes at the header.
      const start = window.innerHeight * 0.55;
      const progress = reduce.matches ? 1 : clamp01((start - top) / Math.max(1, start - stackTop));
      const e = smooth(progress);
      const rest = 1 - e;
      cards.forEach((card, i) => {
        const y = i * peek * rest + expanded[i] * e;
        const z = -i * depth * rest;
        // The top card stays flat so it stays readable. Cards below it tilt, and the tilt fades out early.
        const rx = i === 0 ? 0 : tilt * rest * rest;
        const s = 1 - i * 0.025 * rest;
        card.style.transform = `translate3d(0, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) scale(${s.toFixed(4)})`;
        // Text on the covered layers stays hidden until the layer is visible.
        card.style.setProperty("--stack-content", i === 0 ? "1" : e.toFixed(3));
      });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    measure();
    // Capture phase: scroll events do not bubble, and the list may scroll inside a container instead of the window.
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    cards.forEach((card) => observer.observe(card));

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", measure);
      observer.disconnect();
      wrap.style.height = "";
      for (const card of cards) {
        card.style.transform = "";
        card.style.removeProperty("--stack-content");
      }
    };
  }, [pile.length, stackTop, peek, depth, tilt]);

  return (
    <div className={`relative ${className}`.trim()}>
      {flat.map((child, i) => (
        <Fragment key={key(child, i)}>
          <div className="mb-3">{child}</div>
        </Fragment>
      ))}
      {pile.length > 0 && (
        <div ref={pileRef} className="relative" style={{ perspective: 900, transformStyle: "preserve-3d" }}>
          {pile.map((child, i) => (
            <div
              key={key(child, i)}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="stack-card absolute inset-x-0 top-0"
              style={{ transformOrigin: "50% 0", zIndex: pile.length - i }}
            >
              {child}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ScrollStack;
