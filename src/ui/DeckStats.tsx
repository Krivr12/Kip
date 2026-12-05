import type { Card } from "../db/db";

interface Props {
  cards: Card[];
}

/** A card counts as mastered once it is in Review state with an interval of 21 days or more. */
const MASTERED_DAYS = 21;

const R = 48;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** Radial gauge of mastered cards, with the read / not read split below it. */
export function DeckStats({ cards }: Props) {
  const total = cards.length;
  const mastered = cards.filter((c) => c.state === 2 && c.scheduledDays >= MASTERED_DAYS).length;
  const read = cards.filter((c) => c.state !== 0).length;
  const left = total - mastered;
  const percent = total === 0 ? 0 : Math.round((mastered / total) * 100);
  const readPercent = total === 0 ? 0 : (read / total) * 100;

  return (
    <section aria-label="Deck statistics" className="rounded-card bg-surface p-5 shadow-card">
      <div className="flex items-center gap-5">
        <div
          role="img"
          aria-label={`${mastered} of ${total} cards mastered`}
          className="relative size-32 shrink-0"
        >
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" fill="none" aria-hidden="true">
            <circle cx="60" cy="60" r={R} strokeWidth="12" className="stroke-progress-track" />
            <circle
              cx="60"
              cy="60"
              r={R}
              strokeWidth="12"
              strokeLinecap="round"
              className="stroke-progress-fill transition-[stroke-dashoffset] duration-300"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - (total === 0 ? 0 : mastered / total))}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-h2 font-bold">{percent}%</span>
            <span className="text-caption text-text-secondary">mastered</span>
          </div>
        </div>
        <dl className="min-w-0 flex-1 space-y-3">
          <div>
            <dt className="text-body-sm text-text-secondary">Mastered</dt>
            <dd className="text-h3 font-semibold">{mastered.toLocaleString()}</dd>
          </div>
          <div>
            <dt className="text-body-sm text-text-secondary">Left to master</dt>
            <dd className="text-h3 font-semibold">{left.toLocaleString()}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 border-t border-divider-subtle pt-4">
        <div
          role="progressbar"
          aria-label="Cards read"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={read}
          className="h-2 overflow-hidden rounded-pill bg-progress-track"
        >
          <div className="h-full rounded-pill bg-progress-fill" style={{ width: `${readPercent}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-body-sm">
          <span>
            <span className="font-semibold">{read.toLocaleString()}</span>{" "}
            <span className="text-text-secondary">read</span>
          </span>
          <span>
            <span className="font-semibold">{(total - read).toLocaleString()}</span>{" "}
            <span className="text-text-secondary">not read</span>
          </span>
        </div>
      </div>
    </section>
  );
}
