import { useEffect, useState } from "react";
import { addExam, deleteExam, MAX_EXAM_NAME, parseDateInput, startOfDay, toDateInput, updateExam } from "../data/exams";
import { db, type Deck, type Exam } from "../db/db";
import { primaryButton, secondaryButton, textField } from "./buttons";
import { Sheet } from "./Sheet";

interface Props {
  /** The exam being edited, or undefined to add one. */
  exam?: Exam;
  onClose: () => void;
  onSaved: () => void;
}

/** Add or edit an exam: name, date, and the deck that prepares for it. */
export function ExamSheet({ exam, onClose, onSaved }: Props) {
  const [name, setName] = useState(exam?.name ?? "");
  const [date, setDate] = useState(() => toDateInput(exam?.date ?? startOfDay(Date.now() + 7 * 86_400_000)));
  const [deckId, setDeckId] = useState(exam?.deckId ?? "");
  const [decks, setDecks] = useState<Deck[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void db.decks.orderBy("name").toArray().then(setDecks);
  }, []);

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await task();
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the exam.");
      setBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      const day = parseDateInput(date);
      if (day === undefined) throw new Error("Pick an exam date.");
      if (exam) await updateExam(exam.id, name, day, deckId || undefined);
      else await addExam(name, day, deckId || undefined);
    });

  return (
    <Sheet title={exam ? "Edit exam" : "Add exam"} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div>
          <label htmlFor="exam-name" className="text-label font-semibold text-text-secondary">
            Exam name
          </label>
          <input
            id="exam-name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, MAX_EXAM_NAME))}
            placeholder="e.g. Organic Chem midterm"
            autoFocus={!exam}
            className={`mt-1 ${textField}`}
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="min-w-0">
            <label htmlFor="exam-date" className="text-label font-semibold text-text-secondary">
              Date
            </label>
            <input
              id="exam-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`num mt-1 ${textField}`}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="exam-deck" className="text-label font-semibold text-text-secondary">
              Deck
            </label>
            <select
              id="exam-deck"
              value={deckId}
              onChange={(e) => setDeckId(e.target.value)}
              className={`mt-1 truncate ${textField}`}
            >
              <option value="">No deck</option>
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-label text-text-secondary">
          Link a deck to see how many cards a day you need to learn before the exam.
        </p>
        <p role="alert" className="text-body-sm text-orange empty:hidden">
          {error}
        </p>
        <button type="submit" disabled={busy || !name.trim() || !date} className={primaryButton}>
          {exam ? "Save exam" : "Add exam"}
        </button>
        {exam && (
          <button type="button" disabled={busy} onClick={() => void run(() => deleteExam(exam.id))} className={secondaryButton}>
            Remove exam
          </button>
        )}
      </form>
    </Sheet>
  );
}
