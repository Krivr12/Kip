import { useCallback, useEffect, useState } from "react";
import { loadExamRows, type ExamRow } from "../data/exams";
import type { Exam } from "../db/db";
import { screenTitle, sectionTitle } from "./buttons";
import { ExamList, ExamsEmpty } from "./ExamList";
import { ExamSheet } from "./ExamSheet";
import { PlusIcon } from "./icons";

interface Props {
  onOpenDeck: (deckId: string) => void;
}

/** Exams tab: countdowns and the daily card load for each exam (Kip.md §1.9). */
export function ExamsScreen({ onOpenDeck }: Props) {
  const [rows, setRows] = useState<ExamRow[] | null>(null);
  const [sheet, setSheet] = useState<Exam | "new" | null>(null);

  const refresh = useCallback(async () => setRows(await loadExamRows()), []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const upcoming = rows?.filter((r) => r.daysLeft >= 0) ?? [];
  const past = rows?.filter((r) => r.daysLeft < 0) ?? [];
  const open = (row: ExamRow) => (row.exam.deckId && row.deckName ? onOpenDeck(row.exam.deckId) : setSheet(row.exam));

  return (
    <div className="screen-enter flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <div className="flex items-center justify-between py-1">
          <h1 className={screenTitle}>Exams</h1>
          <button
            type="button"
            onClick={() => setSheet("new")}
            className="tactile flex min-h-11 items-center gap-1.5 rounded-pill bg-action-primary px-4 text-body-sm font-semibold text-action-primary-text shadow-card"
          >
            <PlusIcon className="size-4" />
            Add exam
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-7 px-inset pt-4 pb-dock">
        {rows === null ? null : rows.length === 0 ? (
          <ExamsEmpty onAdd={() => setSheet("new")} />
        ) : (
          <>
            <section aria-labelledby="upcoming-heading" className="space-y-2.5">
              <h2 id="upcoming-heading" className={`${sectionTitle} px-0.5`}>
                Upcoming
              </h2>
              {upcoming.length === 0 ? (
                <p className="glass rounded-card p-4 text-body-sm text-text-secondary">No upcoming exams.</p>
              ) : (
                <ExamList rows={upcoming} onOpen={open} onEdit={(r) => setSheet(r.exam)} />
              )}
            </section>
            {past.length > 0 && (
              <section aria-labelledby="past-heading" className="space-y-2.5">
                <h2 id="past-heading" className={`${sectionTitle} px-0.5`}>
                  Past
                </h2>
                <ExamList rows={past} onOpen={open} onEdit={(r) => setSheet(r.exam)} />
              </section>
            )}
          </>
        )}
      </main>

      {sheet && (
        <ExamSheet exam={sheet === "new" ? undefined : sheet} onClose={() => setSheet(null)} onSaved={() => void refresh()} />
      )}
    </div>
  );
}
