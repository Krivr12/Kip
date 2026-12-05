const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

/** Placeholder until the Stats screen is built. */
export function StatsScreen() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <h1 className="py-3 text-h1 font-bold">Stats</h1>
      </header>
      <main className="flex-1 px-inset pb-6">
        <div className="flex flex-col items-center rounded-feature bg-surface p-6 text-center shadow-card">
          <img src={assetUrl("kip-sleeping.png")} alt="" className="size-28" />
          <h2 className="mt-3 text-h3 font-semibold">Stats are coming soon</h2>
          <p className="mt-1 text-body-sm text-text-secondary">Your retention and review history will show up here.</p>
        </div>
      </main>
    </div>
  );
}
