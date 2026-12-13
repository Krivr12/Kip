import type { Card } from "../db/db";

interface Props {
  cards: Card[];
}

/** A card counts as mastered once it is in Review state with an interval of 21 days or more. */
const MASTERED_DAYS = 21;

const R = 34;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** One progress ring (mastered %) beside the New / Learning / Review breakdown (agent-docs/DESIGN.md §7). */
export function DeckStats({ cards }: Props) {
  const active = cards.filter((c) => c.status === "active");
  const total = active.length;
  const mastered = active.filter((c) => c.state === 2 && c.scheduledDays >= MASTERED_DAYS).length;
  const counts = {
    New: active.filter((c) => c.state === 0).length,
    Learning: active.filter((c) => c.state === 1 || c.state === 3).length,
    Review: active.filter((c) => c.state === 2).length,
  };
  const ratio = total === 0 ? 0 : mastered / total;

  return (
    <section aria-label="Deck progress" className="glass flex items-center gap-4 rounded-feature p-4">
      <div role="img" aria-label={`${mastered} of ${total} cards mastered`} className="relative size-21 shrink-0">
        <svg viewBox="0 0 84 84" className="size-full -rotate-90" fill="none" aria-hidden="true">
          <circle cx="42" cy="42" r={R} strokeWidth="7" className="stroke-progress-track" />
          <circle
            cx="42"
            cy="42"
            r={R}
            strokeWidth="7"
            strokeLinecap="round"
            className="stroke-progress-fill transition-[stroke-dashoffset] duration-700 ease-spring"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - ratio)}
          />
        </svg>
        <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="num text-body font-semibold leading-none">{Math.round(ratio * 100)}%</span>
          <span className="mt-1 text-label leading-none text-text-secondary">mastered</span>
        </div>
      </div>
      <dl className="grid min-w-0 flex-1 grid-cols-3 gap-2 text-center">
        {Object.entries(counts).map(([label, n]) => (
          <div key={label} className="flex flex-col-reverse rounded-row bg-surface-secondary px-1 py-2.5">
            <dt className="mt-0.5 truncate text-label font-medium text-text-secondary">{label}</dt>
            <dd className="num text-h3 font-semibold">{n.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
