import type { ReactNode } from "react";

/** Settings group: a small label above one frosted card with divided rows. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="space-y-2">
      <h2 className="px-1 text-label font-semibold uppercase tracking-wider text-text-secondary">{title}</h2>
      <div className="glass divide-y divide-divider-subtle overflow-hidden rounded-card">{children}</div>
    </section>
  );
}
