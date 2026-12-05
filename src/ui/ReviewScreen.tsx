import { useEffect, useRef, useState } from "react";
import type { Grade } from "ts-fsrs";
import { suspendCard } from "../data/cards";
import {
  buildQueue,
  formatInterval,
  getReviewLimits,
  gradeCard,
  LEARNING_WINDOW_MS,
  previewIntervals,
  type ReviewLimits,
  undoReview,
} from "../data/review";
import { db, type Card } from "../db/db";
import { BackButton } from "./BackButton";
import { CardSheet } from "./CardSheet";
import { primaryButton, secondaryButton } from "./buttons";
import { UndoIcon } from "./icons";

interface Props {
  deckId: string;
  onExit: () => void;
}

type Screen = "loading" | "review" | "empty" | "done";

/** The last graded review, kept in memory so Undo can reverse it. */
interface UndoStep {
  before: Card;
  logId: string;
  rating: Grade;
}

const GRADES: { rating: Grade; label: string }[] = [
  { rating: 1, label: "Again" },
  { rating: 2, label: "Hard" },
  { rating: 3, label: "Good" },
  { rating: 4, label: "Easy" },
];

/** Screen quadrants shown while dragging a card. Left = miss, right = recalled; top = Again/Easy, bottom = Hard/Good. */
const QUADRANTS: { rating: Grade; label: string; position: string }[] = [
  { rating: 1, label: "Again", position: "items-start justify-start pt-24" },
  { rating: 4, label: "Easy", position: "items-start justify-end pt-24" },
  { rating: 2, label: "Hard", position: "items-end justify-start pb-24" },
  { rating: 3, label: "Good", position: "items-end justify-end pb-24" },
];

/** Finger travel in px before a touch counts as a drag instead of a tap. */
const DRAG_START_PX = 12;

/** Which grade the screen position falls in: top-left Again, top-right Easy, bottom-left Hard, bottom-right Good. */
function quadrantAt(x: number, y: number): Grade {
  const right = x >= window.innerWidth / 2;
  const bottom = y >= window.innerHeight / 2;
  if (bottom) return right ? 3 : 2;
  return right ? 4 : 1;
}

/** An in-progress card drag. `released` keeps the card at the drop point while the grade is saved. */
interface Drag {
  startX: number;
  startY: number;
  x: number;
  y: number;
  released: boolean;
}

const assetUrl = (name: string) => `${import.meta.env.BASE_URL}${name}`;

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * One deck's review session. Progress is saved after every grade, so leaving mid-session loses nothing.
 * Tap the card to show the answer, then drag it into a screen quadrant to grade it.
 * Keys: Space flips, 1–4 grade.
 */
export function ReviewScreen({ deckId, onExit }: Props) {
  const [screen, setScreen] = useState<Screen>("loading");
  const [limits, setLimits] = useState<ReviewLimits | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [reviewed, setReviewed] = useState(0);
  const [again, setAgain] = useState(0);
  const [undoStep, setUndoStep] = useState<UndoStep | null>(null);
  const [editing, setEditing] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);
  const shownAt = useRef(Date.now());
  const startedAt = useRef(Date.now());
  const [drag, setDrag] = useState<Drag | null>(null);

  const current = queue[0];

  function beginBusy(): boolean {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    return true;
  }
  function endBusy() {
    busyRef.current = false;
    setBusy(false);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const lim = await getReviewLimits();
        const due = await buildQueue(deckId, lim, Date.now());
        if (cancelled) return;
        setLimits(lim);
        startedAt.current = Date.now();
        shownAt.current = Date.now();
        if (due.length === 0) setScreen("empty");
        else {
          setQueue(due);
          setScreen("review");
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the review.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [deckId]);

  // Finish when the queue runs out. Undo can bring the screen back to "review".
  useEffect(() => {
    if (screen === "review" && queue.length === 0) {
      setElapsedMs(Date.now() - startedAt.current);
      setScreen("done");
    }
  }, [screen, queue]);

  function flip() {
    if (!current || flipped || screen !== "review") return;
    setFlipped(true);
  }

  async function grade(rating: Grade) {
    if (!current || !flipped || !limits || !beginBusy()) return;
    setError("");
    try {
      const now = Date.now();
      const result = await gradeCard(current, rating, now - shownAt.current, limits.retention);
      // Learning cards due soon come back later in this same session.
      const learning = result.card.state === 1 || result.card.state === 3;
      const requeue = learning && result.card.due <= now + LEARNING_WINDOW_MS;
      setUndoStep({ before: result.before, logId: result.log.id, rating });
      setReviewed((n) => n + 1);
      setCompleted((n) => n + 1);
      if (rating === 1) setAgain((n) => n + 1);
      setQueue((q) => [...q.slice(1), ...(requeue ? [result.card] : [])]);
      setFlipped(false);
      shownAt.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that review. Try again.");
    } finally {
      endBusy();
    }
  }

  async function undo() {
    if (!undoStep || !beginBusy()) return;
    setError("");
    try {
      await undoReview(undoStep.before, undoStep.logId);
      const restored = undoStep.before;
      setQueue((q) => [restored, ...q.filter((c) => c.id !== restored.id)]);
      setReviewed((n) => n - 1);
      setCompleted((n) => n - 1);
      if (undoStep.rating === 1) setAgain((n) => n - 1);
      setUndoStep(null);
      setFlipped(false);
      setScreen("review");
      shownAt.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not undo. Try again.");
    } finally {
      endBusy();
    }
  }

  async function suspend() {
    if (!current || !beginBusy()) return;
    setError("");
    try {
      await suspendCard(current.id);
      setQueue((q) => q.filter((c) => c.id !== current.id));
      setCompleted((n) => n + 1);
      setUndoStep(null);
      setFlipped(false);
      shownAt.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not suspend this card.");
    } finally {
      endBusy();
    }
  }

  /** Reload the current card after the edit sheet closes. A deleted card leaves the queue. */
  async function refreshCurrent() {
    if (!current) return;
    const id = current.id;
    const fresh = await db.cards.get(id);
    if (fresh) setQueue((q) => q.map((c) => (c.id === id ? fresh : c)));
    else {
      setQueue((q) => q.filter((c) => c.id !== id));
      setFlipped(false);
      shownAt.current = Date.now();
    }
  }

  // Keyboard: Space flips, 1–4 grade once the answer is visible.
  useEffect(() => {
    if (screen !== "review" || editing) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("input, textarea, select, [contenteditable]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " ") {
        if (!flipped) {
          e.preventDefault();
          flip();
        }
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        void grade(Number(e.key) as Grade);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const total = completed + queue.length;
  const progress = total === 0 ? 100 : Math.round((completed / total) * 100);
  const position = Math.min(completed + 1, total);

  const header = (
    <header className="pt-safe px-inset">
      <div className="flex items-center justify-between py-2">
        <BackButton onClick={onExit} label="Exit review" icon="close" />
        {screen === "review" && (
          <>
            <p className="text-body font-semibold tabular-nums" aria-label={`Card ${position} of ${total}`}>
              {position} / {total}
            </p>
            <button
              type="button"
              onClick={undo}
              disabled={!undoStep || busy}
              aria-label="Undo last review"
              className="-mr-3 flex size-11 shrink-0 items-center justify-center rounded-pill text-icon-primary disabled:text-text-tertiary"
            >
              <UndoIcon />
            </button>
          </>
        )}
      </div>
      {screen === "review" && (
        <div
          role="progressbar"
          aria-label="Session progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-1.5 overflow-hidden rounded-pill bg-progress-track"
        >
          <div className="h-full rounded-pill bg-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      )}
    </header>
  );

  if (screen === "loading") {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        {header}
        {error && <p className="px-inset text-body-sm text-text-secondary">{error}</p>}
      </div>
    );
  }

  if (screen === "empty" || screen === "done") {
    const isDone = screen === "done";
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        {header}
        <main className="flex flex-1 flex-col items-center justify-center gap-4 px-inset pb-6 text-center">
          <img src={assetUrl("kip-sleeping.png")} alt="" className="size-44" />
          <h1 className="text-h2 font-bold">{isDone ? "Session complete" : "Nothing due right now"}</h1>
          {isDone ? (
            <>
              <dl className="grid w-full grid-cols-3 gap-2 rounded-card bg-surface p-4 shadow-card">
                <Stat label="Reviewed" value={reviewed.toLocaleString()} />
                <Stat label="Time" value={formatDuration(elapsedMs)} />
                <Stat
                  label="Accuracy"
                  value={reviewed === 0 ? "–" : `${Math.round(((reviewed - again) / reviewed) * 100)}%`}
                />
              </dl>
              <p className="text-body text-text-secondary">Kip is sleeping. Sleep helps your memory settle.</p>
            </>
          ) : (
            <p className="text-body text-text-secondary">New and due cards in this deck will show up here later.</p>
          )}
          {undoStep && isDone && (
            <button type="button" onClick={undo} disabled={busy} className={secondaryButton}>
              Undo last review
            </button>
          )}
          <button type="button" onClick={onExit} className={`${primaryButton} max-w-sm`}>
            Back to deck
          </button>
          {error && <p className="text-body-sm text-text-secondary">{error}</p>}
        </main>
      </div>
    );
  }

  if (!current || !limits) return null;

  const preview = previewIntervals(current, limits.retention, Date.now());

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      {header}
      <main className="flex flex-1 flex-col gap-4 px-inset pb-6 pt-4">
        <div
          className="flex min-h-72 flex-1"
          style={
            drag
              ? {
                  transform: `translate(${drag.x - drag.startX}px, ${drag.y - drag.startY}px) rotate(${(drag.x - drag.startX) * 0.03}deg)`,
                  opacity: drag.released ? 0 : 1,
                  transition: drag.released ? "opacity 150ms linear" : "none",
                }
              : { transition: "transform 200ms ease-out, opacity 150ms linear" }
          }
        >
          <div
            onClick={flipped ? undefined : flip}
            onPointerDown={(e) => {
              if (!flipped || busy) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setDrag({ startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, released: false });
            }}
            onPointerMove={(e) => {
              const x = e.clientX;
              const y = e.clientY;
              setDrag((d) => (d && !d.released ? { ...d, x, y } : d));
            }}
            onPointerUp={(e) => {
              if (!drag || drag.released) return;
              const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) >= DRAG_START_PX;
              if (!moved) {
                setDrag(null);
                return;
              }
              setDrag({ ...drag, x: e.clientX, y: e.clientY, released: true });
              void grade(quadrantAt(e.clientX, e.clientY)).finally(() => setDrag(null));
            }}
            onPointerCancel={() => setDrag((d) => (d?.released ? d : null))}
            className={`flip-scene flex flex-1 select-none ${flipped ? "touch-none" : "touch-pan-y"}`}
          >
            {/* Keyed so each new card mounts face-up; otherwise the next answer would show while flipping back. */}
            <div key={`${current.id}:${reviewed}:${completed}`} className="flip-inner w-full" data-flipped={flipped}>
              <div
                aria-hidden={flipped}
                className="flip-face absolute inset-0 flex overflow-y-auto rounded-feature bg-surface p-6 text-center shadow-card"
              >
                <p className="m-auto whitespace-pre-wrap break-words text-h3 font-semibold">{current.front}</p>
              </div>
              <div
                aria-hidden={!flipped}
                className="flip-face flip-face-back absolute inset-0 flex overflow-y-auto rounded-feature bg-surface p-6 text-center shadow-card"
              >
                <div className="m-auto flex w-full flex-col items-center">
                  <p className="whitespace-pre-wrap break-words text-h3 font-semibold">{current.front}</p>
                  <hr className="my-6 w-full border-divider-subtle" />
                  <p className="whitespace-pre-wrap break-words text-body text-text-secondary">{current.back}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {flipped && (
          // Visually hidden so screen-reader and keyboard users can still grade without dragging.
          <div role="group" aria-label="Grade this card" className="sr-only">
            {GRADES.map(({ rating, label }) => (
              <button key={rating} type="button" onClick={() => void grade(rating)} disabled={busy}>
                {label}, next review in {formatInterval(preview[rating])}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={busy}
            className="flex min-h-11 flex-1 items-center justify-center rounded-row bg-surface-secondary text-body-sm font-semibold disabled:opacity-50"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={suspend}
            disabled={busy}
            className="flex min-h-11 flex-1 items-center justify-center rounded-row bg-surface-secondary text-body-sm font-semibold disabled:opacity-50"
          >
            Suspend
          </button>
        </div>
        {error && <p role="alert" className="text-body-sm text-text-secondary">{error}</p>}
      </main>

      {/* Quadrant overlay: faint until the card is dragged over a quadrant. Sits above the card, ignores touches. */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 z-30 grid grid-cols-2 grid-rows-2 gap-0.5 transition-opacity duration-150 ${
          drag && !drag.released ? "opacity-100" : "opacity-0"
        }`}
      >
        {QUADRANTS.map(({ rating, label, position }) => {
          const active =
            !!drag &&
            !drag.released &&
            Math.hypot(drag.x - drag.startX, drag.y - drag.startY) >= DRAG_START_PX &&
            quadrantAt(drag.x, drag.y) === rating;
          return (
            <div
              key={rating}
              className={`flex px-inset transition-colors duration-100 ${position} ${
                active ? "bg-text-primary/15" : "bg-text-primary/[0.03]"
              }`}
            >
              <div className={`text-center ${active ? "text-text-primary" : "text-text-tertiary"}`}>
                <p className="text-h3 font-semibold">{label}</p>
                <p className="text-caption font-medium tabular-nums">{formatInterval(preview[rating])}</p>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <CardSheet
          deckId={current.deckId}
          card={current}
          onClose={() => setEditing(false)}
          onSaved={() => void refreshCurrent()}
        />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption text-text-secondary">{label}</dt>
      <dd className="text-h3 font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
