import { useEffect, useState } from "react";
import { loadStats, type Stats, type StatsRange } from "../data/stats";
import { screenTitle } from "./buttons";
import { BarChartIcon } from "./icons";

const RANGES: { value: StatsRange; label: string }[] = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: "all", label: "All" },
];

const weekday = (offset: number) =>
  offset === 0
    ? "Today"
    : new Date(Date.now() + offset * 86_400_000).toLocaleDateString(undefined, { weekday: "short" });

/** Stats tab: retention, total reviews, cards by state, streak and a 7-day forecast. */
export function StatsScreen() {
  const [range, setRange] = useState<StatsRange>(7);
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadStats(range).then((s) => {
      if (!cancelled) setStats(s);
    });
    return () => {
      cancelled = true;
    };
  }, [range]);

  const totalCards = stats ? stats.newCards + stats.learningCards + stats.reviewCards + stats.suspendedCards : 0;
  const empty = stats !== null && totalCards === 0 && stats.streak === 0 && stats.totalReviews === 0;
  const maxForecast = Math.max(1, ...(stats?.forecast ?? [0]));
  const forecastTotal = stats?.forecast.reduce((a, b) => a + b, 0) ?? 0;

  return (
    <div className="screen-enter flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <h1 className={`${screenTitle} py-1`}>Stats</h1>
        <p className="mt-1 text-body-sm text-text-secondary">Your study summary, kept on this device.</p>
      </header>
      <main className="flex-1 space-y-4 px-inset pt-4 pb-dock">
        {stats === null ? null : empty ? (
          <div className="glass flex flex-col items-center rounded-feature p-6 text-center">
            <span className="flex size-12 items-center justify-center rounded-pill bg-pill">
              <BarChartIcon className="size-5 text-icon-secondary" />
            </span>
            <h2 className="mt-3 font-serif text-section">Nothing to show yet</h2>
            <p className="mt-1 text-body-sm text-text-secondary">Study a deck and your progress will show up here.</p>
          </div>
        ) : (
          <>
            <div role="group" aria-label="Time range" className="glass grid grid-cols-3 gap-1 rounded-pill p-1">
              {RANGES.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => setRange(r.value)}
                  aria-pressed={range === r.value}
                  className={`tactile min-h-11 rounded-pill text-body-sm font-semibold ${
                    range === r.value ? "bg-action-primary text-action-primary-text" : "text-text-secondary"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <section aria-label="Retention rate" className="glass rounded-card p-4">
                <p className="text-label font-medium text-text-secondary">Retention rate</p>
                <p className="num mt-1 text-display font-semibold">
                  {stats.retention === undefined ? "–" : `${Math.round(stats.retention * 100)}%`}
                </p>
              </section>
              <section aria-label="Total reviews" className="glass rounded-card p-4">
                <p className="text-label font-medium text-text-secondary">Total reviews</p>
                <p className="num mt-1 text-display font-semibold">{stats.totalReviews.toLocaleString()}</p>
              </section>
            </div>

            <section aria-label="Streak" className="glass rounded-card p-4">
              <p className="text-label font-medium text-text-secondary">Study streak</p>
              <p className="num mt-1 text-display font-semibold">
                {stats.streak}
                <span className="ml-1.5 font-sans text-body font-normal text-text-secondary">
                  {stats.streak === 1 ? "day" : "days"}
                </span>
              </p>
              <p className="mt-1 text-body-sm text-text-secondary">
                {stats.streak === 0 ? "Review a card today to start a streak." : "Days in a row with at least one review."}
              </p>
            </section>

            <section aria-labelledby="states-heading" className="glass space-y-3 rounded-feature p-5">
              <h2 id="states-heading" className="font-serif text-h1">
                Cards by state
              </h2>
              <dl className="grid grid-cols-2 gap-2.5">
                {[
                  ["New", stats.newCards],
                  ["Learning", stats.learningCards],
                  ["Review", stats.reviewCards],
                  ["Suspended", stats.suspendedCards],
                ].map(([label, n]) => (
                  <div key={label} className="flex flex-col-reverse rounded-tile bg-surface-secondary px-3 py-3 text-center">
                    <dt className="mt-0.5 text-label font-medium text-text-secondary">{label}</dt>
                    <dd className="num text-h2 font-semibold">{(n as number).toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="forecast-heading" className="glass space-y-4 rounded-feature p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="forecast-heading" className="font-serif text-h1">
                  Upcoming reviews
                </h2>
                <span className="num shrink-0 text-label text-text-secondary">{forecastTotal.toLocaleString()} total</span>
              </div>
              <p className="-mt-2 text-body-sm text-text-secondary">Learned cards coming due over the next 7 days.</p>
              <ul className="flex h-36 items-end gap-2">
                {stats.forecast.map((n, i) => (
                  <li key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                    <span className="num text-label font-semibold">{n}</span>
                    <div
                      className={`w-full rounded-t-xl transition-[height] duration-500 ${
                        n === 0 ? "bg-surface-tertiary" : "bg-action-primary"
                      }`}
                      style={{ height: `${Math.max(8, (n / maxForecast) * 80)}px` }}
                    />
                    <span className="num text-label text-text-secondary">{weekday(i)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
