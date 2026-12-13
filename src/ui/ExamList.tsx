import { countdownLabel, type ExamRow } from "../data/exams";
import { CalendarIcon, MoreIcon } from "./icons";

/** Exams within this many days get the orange "In Nd" pill. */
export const URGENT_DAYS = 3;

interface Props {
  rows: ExamRow[];
  /** Tapping a row: open the linked deck, or edit the exam when it has none. */
  onOpen: (row: ExamRow) => void;
  onEdit: (row: ExamRow) => void;
}

/** Exam rows with a tinted date block, countdown and daily load (agent-docs/DESIGN.md §7 Home). */
export function ExamList({ rows, onOpen, onEdit }: Props) {
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => {
        const { exam, daysLeft, deckName, cardsPerDay } = row;
        const date = new Date(exam.date);
        const urgent = daysLeft >= 0 && daysLeft <= URGENT_DAYS;
        const past = daysLeft < 0;
        const detail = [
          countdownLabel(daysLeft),
          !past && cardsPerDay !== undefined ? `${cardsPerDay.toLocaleString()} cards/day` : undefined,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <li key={exam.id} className={`glass flex items-center rounded-card ${past ? "opacity-70" : ""}`}>
            <button
              type="button"
              onClick={() => onOpen(row)}
              className="tactile flex min-h-18 min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 text-left"
            >
              <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-[14px] bg-pill">
                <span className="num text-label font-semibold uppercase leading-none text-text-secondary">
                  {date.toLocaleDateString(undefined, { month: "short" })}
                </span>
                <span className="num text-h3 font-bold leading-tight">{date.getDate()}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-body font-semibold">{exam.name}</span>
                  {urgent && (
                    <span className="num shrink-0 rounded-pill bg-orange px-2.5 py-0.5 text-label font-semibold text-on-orange">
                      {daysLeft === 0 ? "Today" : `In ${daysLeft}d`}
                    </span>
                  )}
                </span>
                <span className="num mt-1 block truncate text-label text-text-secondary">{detail}</span>
                {deckName && <span className="mt-0.5 block truncate text-label text-text-secondary">{deckName}</span>}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(row)}
              aria-label={`Edit ${exam.name}`}
              className="tactile mr-2 flex size-11 shrink-0 items-center justify-center rounded-pill text-icon-secondary"
            >
              <MoreIcon className="size-5" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Empty state for exams: a line icon and plain copy, no illustration. */
export function ExamsEmpty({ onAdd }: { onAdd: () => void }) {
  return (
    <button type="button" onClick={onAdd} className="tactile glass flex w-full items-center gap-3.5 rounded-card p-4 text-left">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-pill">
        <CalendarIcon className="size-5 text-icon-secondary" />
      </span>
      <span className="min-w-0">
        <span className="block text-body font-semibold">No exams yet</span>
        <span className="block text-body-sm text-text-secondary">Add an exam date to plan your reviews.</span>
      </span>
    </button>
  );
}
