import { useState } from "react";

interface Props {
  /** Total number of items. */
  count: number;
  /** Zero-based active index. */
  active: number;
  label?: string;
}

const VISIBLE = 6;
/** Number of faded dots shown on each side of the six full ones. */
const EDGE = 2;
/** Width of one dot slot in px. */
const SLOT = 14;
const DOT = 8;

/**
 * Pagination dots as a small carousel. All dots are the same size and sit still on a strip. Six show at
 * full strength with two fading dots on each side. The active dot walks across the six; at the right-most
 * (or left-most) it stays put while the strip slides one dot per card. Only the active dot changes color.
 */
export function PageDots({ count, active, label = "Progress" }: Props) {
  const current = Math.min(Math.max(active, 0), Math.max(count - 1, 0));
  const maxStart = Math.max(count - VISIBLE, 0);
  const [start, setStart] = useState(0);

  // Move the window only when the active dot leaves it.
  let nextStart = Math.min(start, maxStart);
  if (current < nextStart) nextStart = current;
  else if (current > nextStart + VISIBLE - 1) nextStart = Math.min(current - (VISIBLE - 1), maxStart);
  if (nextStart !== start) setStart(nextStart);

  if (count <= 0) return null;

  const left = Math.min(EDGE, nextStart);
  const right = Math.min(EDGE, Math.max(count - nextStart - VISIBLE, 0));
  const width = (left + Math.min(count, VISIBLE) + right) * SLOT;
  const fade = `linear-gradient(to right, transparent 0, black ${left * SLOT}px, black ${width - right * SLOT}px, transparent ${width}px)`;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={current + 1}
      className="flex h-3 items-center justify-center"
    >
      <div
        className="h-3 overflow-hidden transition-[width] duration-300 ease-out"
        style={{ width, maskImage: fade, WebkitMaskImage: fade }}
      >
        <div
          className="flex h-full items-center transition-transform duration-300 ease-out"
          style={{ transform: `translateX(${-(nextStart - left) * SLOT}px)` }}
        >
          {Array.from({ length: count }, (_, index) => (
            <span key={index} className="flex shrink-0 items-center justify-center" style={{ width: SLOT }}>
              <span
                style={{ width: DOT, height: DOT }}
                className={`rounded-pill transition-colors duration-300 ${
                  index === current ? "bg-progress-fill" : "bg-progress-track"
                }`}
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
