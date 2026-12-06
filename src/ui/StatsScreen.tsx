import { useEffect, useState } from "react";
import { loadStats, type Stats, type StatsRange } from "../data/stats";

const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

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

  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <h1 className="py-3 text-h1 font-bold">Stats</h1>
      </header>
      <main className="flex-1 space-y-4 px-inset pb-6">
        {stats === null ? null : empty ? (
          <div className="flex flex-col items-center rounded-feature bg-surface p-6 text-center shadow-card">
            <img src={assetUrl("kip-sleeping.png")} alt="" className="size-28" />
            <h2 className="mt-3 text-h3 font-semibold">Nothing to show yet</h2>
            <p className="mt-1 text-body-sm text-text-secondary">Study a deck and your progress will show up here.</p>
          </div>
        ) : (
          <>
            <div role="group" aria-label="Time range" className="flex rounded-pill bg-surface-secondary p-1">
              {RANGES.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => setRange(r.value)}
                  aria-pressed={range === r.value}
                  className={`min-h-9 flex-1 rounded-pill text-body-sm font-semibold ${
                    range === r.value ? "bg-surface shadow-card" : "text-text-secondary"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <section aria-label="Streak" className="rounded-card bg-surface p-4 shadow-card">
              <p>
                <span className="text-display font-bold tabular-nums">{stats.streak}</span>{" "}
                <span className="text-body-sm text-text-secondary">day streak</span>
              </p>
              <p className="text-body-sm text-text-secondary">
                {stats.streak === 0 ? "Review a card today to start a streak." : "Days in a row with at least one review."}
              </p>
            </section>

            <div className="grid grid-cols-2 gap-3">
              <section aria-label="Retention rate" className="rounded-card bg-surface p-4 shadow-card">
                <p className="text-h1 font-bold tabular-nums">
                  {stats.retention === undefined ? "–" : `${Math.round(stats.retention * 100)}%`}
                </p>
                <p className="text-body-sm text-text-secondary">Retention rate</p>
              </section>
              <section aria-label="Total reviews" className="rounded-card bg-surface p-4 shadow-card">
                <p className="text-h1 font-bold tabular-nums">{stats.totalReviews.toLocaleString()}</p>
                <p className="text-body-sm text-text-secondary">Total reviews</p>
              </section>
            </div>

            <section aria-labelledby="states-heading" className="rounded-card bg-surface p-4 shadow-card">
              <h2 id="states-heading" className="text-h3 font-semibold">
                Cards by state
              </h2>
              <dl className="mt-3 space-y-2">
                {[
                  ["New", stats.newCards],
                  ["Learning", stats.learningCards],
                  ["Review", stats.reviewCards],
                  ["Suspended", stats.suspendedCards],
                ].map(([label, n]) => (
                  <div key={label} className="flex items-center justify-between">
                    <dt className="text-body text-text-secondary">{label}</dt>
                    <dd className="text-body font-semibold tabular-nums">{(n as number).toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="forecast-heading" className="rounded-card bg-surface p-4 shadow-card">
              <h2 id="forecast-heading" className="text-h3 font-semibold">
                Upcoming reviews
              </h2>
              <p className="text-body-sm text-text-secondary">Learned cards coming due over the next 7 days.</p>
              <ul className="mt-4 flex h-32 items-end gap-2">
                {stats.forecast.map((n, i) => (
                  <li key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-caption font-semibold tabular-nums">{n}</span>
                    <div
                      className="w-full rounded-t-md bg-progress-fill"
                      style={{ height: `${Math.max(4, (n / maxForecast) * 72)}px`, opacity: n === 0 ? 0.2 : 1 }}
                    />
                    <span className="text-caption text-text-secondary">{weekday(i)}</span>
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
