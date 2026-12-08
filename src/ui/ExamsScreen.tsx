import { CalendarIcon } from "./icons";

/** Exams tab. Placeholder until exam countdown planning is built (Kip.md section 1.9). */
export function ExamsScreen() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <h1 className="py-2 text-h1 font-bold">Exams</h1>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-inset pb-6">
        <div className="flex w-full flex-col items-center rounded-feature bg-surface p-6 text-center shadow-card">
          <CalendarIcon className="size-10 text-icon-secondary" />
          <h2 className="mt-3 text-h3 font-semibold">Exams are coming soon</h2>
          <p className="mt-1 text-body-sm text-text-secondary">Plan your study load for an upcoming exam date.</p>
        </div>
      </main>
    </div>
  );
}
