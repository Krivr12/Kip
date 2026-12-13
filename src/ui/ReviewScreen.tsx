import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Grade } from "ts-fsrs";
import { suspendCard } from "../data/cards";
import {
  buildCramQueue,
  buildPracticeQueue,
  buildQueue,
  CRAM_WEAK_RUN,
  cramHint,
  cramOutcome,
  endlessOffset,
  formatInterval,
  getReviewLimits,
  gradeCard,
  LEARNING_WINDOW_MS,
  practiceHint,
  previewIntervals,
  type ReviewLimits,
  undoReview,
} from "../data/review";
import { db, type Card } from "../db/db";
import { BackButton } from "./BackButton";
import { CardSheet } from "./CardSheet";
import { primaryButton, secondaryButton } from "./buttons";
import { getGradeMode } from "./gradeMode";
import { BoltIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons";
import { modeLabel, type StudyMode } from "./studyModes";

interface Props {
  deckId: string;
  /** Spaced review saves to FSRS. One pass and Endless are practice and never touch the schedule. */
  mode: StudyMode;
  onExit: () => void;
}

type Screen = "loading" | "review" | "empty" | "done";

/** The last graded review, kept in memory so Undo can reverse it. */
interface UndoStep {
  before: Card;
  logId: string;
  rating: Grade;
}

type Mode = "normal" | "cram";

/** A card change waiting to run: slide out, change the card, slide the next one in. */
interface Move {
  dir: "next" | "prev";
  kind: "skip" | "back";
  /** True when a swipe already moved the card with the finger, so there is no slide-out. */
  fromSwipe: boolean;
}

/** Strong ease-out for every card transition. Starts fast, so the screen responds at once. */
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** One reversible step. Grades in normal mode are undone in the database; everything else restores a snapshot. */
type HistoryEntry =
  | { kind: "grade"; step: UndoStep }
  | {
      kind: "queue";
      queue: Card[];
      completed: number;
      reviewed: number;
      again: number;
      streaks: [string, number][];
    };

/** How long the CRAM MODE ACTIVATED overlay stays up before it dismisses itself. */
const CRAM_INTRO_MS = 2600;

/** Grade buttons (agent-docs/DESIGN.md §7 Review): Again outlined orange, Hard neutral, Good solid CTA, Easy outlined. */
const GRADES: { rating: Grade; label: string; style: string }[] = [
  { rating: 1, label: "Again", style: "border-[1.5px] border-orange bg-orange-soft text-orange" },
  { rating: 2, label: "Hard", style: "bg-hard text-hard-text" },
  { rating: 3, label: "Good", style: "bg-action-primary text-action-primary-text shadow-card" },
  { rating: 4, label: "Easy", style: "border-[1.5px] border-text-primary text-text-primary" },
];

/** Screen quadrants shown while dragging a card. Left = miss, right = recalled; top = Again/Easy, bottom = Hard/Good. */
const QUADRANTS: { rating: Grade; label: string; activeTint: string }[] = [
  { rating: 1, label: "Again", activeTint: "bg-grade-again/25" },
  { rating: 4, label: "Easy", activeTint: "bg-grade-easy/25" },
  { rating: 2, label: "Hard", activeTint: "bg-grade-hard/25" },
  { rating: 3, label: "Good", activeTint: "bg-grade-good/25" },
];

/** Finger travel in px before a touch counts as a drag instead of a tap. */
const DRAG_START_PX = 12;

/** Touch must stay put this long (ms) to pick the card up. Moving sooner scrolls the answer instead. */
const HOLD_MS = 180;

/** Finger travel in px during the hold that counts as a scroll, not a hold. */
const HOLD_SLOP_PX = 8;

/** Horizontal travel in px that turns a swipe into a card change. */
const SWIPE_COMMIT_PX = 70;

/** Which grade the screen position falls in: top-left Again, top-right Easy, bottom-left Hard, bottom-right Good. */
function quadrantAt(x: number, y: number): Grade {
  const right = x >= window.innerWidth / 2;
  const bottom = y >= window.innerHeight / 2;
  if (bottom) return right ? 3 : 2;
  return right ? 4 : 1;
}

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * One deck's review session. Progress is saved after every grade, so leaving mid-session loses nothing.
 * Tap the card to show the answer. Then hold it for a moment and drag it into a screen quadrant to grade it;
 * moving straight away scrolls a long answer instead.
 * Keys: Space flips, 1–4 grade.
 */
export function ReviewScreen({ deckId, mode: initialStudy, onExit }: Props) {
  /** Which study mode runs. Starts from the prop; an empty spaced session can switch to One pass. */
  const [study, setStudy] = useState<StudyMode>(initialStudy);
  const practice = study !== "spaced";
  const [deckName, setDeckName] = useState("");
  const [screen, setScreen] = useState<Screen>("loading");
  const [limits, setLimits] = useState<ReviewLimits | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState(0);
  const [reviewed, setReviewed] = useState(0);
  const [again, setAgain] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [mode, setMode] = useState<Mode>("normal");
  const [cramIntro, setCramIntro] = useState(false);
  const [editing, setEditing] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);
  /** Consecutive Good answers per card in the current cram session. */
  const streaks = useRef(new Map<string, number>());
  const shownAt = useRef(Date.now());
  const startedAt = useRef(Date.now());
  /** "held" while a card is picked up and dragged, "released" while its grade is saved. Position lives in refs, not state. */
  const [phase, setPhase] = useState<"idle" | "held" | "released">("idle");
  const [overQuadrant, setOverQuadrant] = useState<Grade | null>(null);
  const [swipeActive, setSwipeActive] = useState(false);
  // Chosen in Settings; read once per session.
  const [gradeMode] = useState(getGradeMode);
  const [slide, setSlide] = useState<{ dir: "next" | "prev"; phase: "out" | "in" } | null>(null);
  /** True when the last pointer gesture was a drag, so the click that follows it must not flip the card. */
  const dragged = useRef(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const swiping = useRef(false);
  const holdTimer = useRef<number | undefined>(undefined);
  const holdOrigin = useRef<{ x: number; y: number } | null>(null);
  const lastPoint = useRef({ x: 0, y: 0 });
  const sceneRef = useRef<HTMLDivElement>(null);
  const pickedUp = useRef(false);
  const releasedRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const cramRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const frame = useRef(0);
  const pendingTransform = useRef("");
  /** Wraps the flip card. Slide transitions run on this element, so they never fight the drag transform on cardRef. */
  const slideRef = useRef<HTMLDivElement>(null);
  /** Card changes waiting to run. Taps are queued here so none are lost. */
  const moves = useRef<Move[]>([]);
  /** True from the first move until the queue is empty. */
  const moving = useRef(false);
  /** True while the incoming card is sliding in. A new move may cut that slide short. */
  const sliding = useRef(false);
  const slideTimer = useRef<number | undefined>(undefined);
  /** The latest skip and back functions. Queued moves run these, so they never use a stale queue. */
  const latestActions = useRef<Record<Move["kind"], () => void | Promise<void>>>({ skip: () => {}, back: () => {} });

  const current = queue[0];
  latestActions.current = { skip, back };

  function clearHold() {
    window.clearTimeout(holdTimer.current);
    holdTimer.current = undefined;
    holdOrigin.current = null;
  }

  /**
   * Move the card with the finger. The transform is written straight to the element, at most once per frame,
   * so dragging never re-renders this screen. An empty string puts the card back.
   */
  function paint(transform: string, immediate = false) {
    pendingTransform.current = transform;
    if (immediate) {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      if (cardRef.current) cardRef.current.style.transform = transform;
      return;
    }
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      if (cardRef.current) cardRef.current.style.transform = pendingTransform.current;
    });
  }
  const paintDrag = (dx: number, dy: number, immediate = false) =>
    paint(`translate(${dx}px, ${dy}px) rotate(${dx * 0.03}deg)`, immediate);
  const resetCard = () => paint("", true);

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
        const [lim, deck] = await Promise.all([getReviewLimits(), db.decks.get(deckId)]);
        const due =
          initialStudy === "spaced"
            ? await buildQueue(deckId, lim, Date.now())
            : await buildPracticeQueue(deckId, initialStudy === "endless" ? "shuffle" : "deck");
        if (cancelled) return;
        setDeckName(deck?.name ?? "");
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
  }, [deckId, initialStudy]);

  // Finish when the queue runs out. Undo can bring the screen back to "review".
  useEffect(() => {
    if (screen === "review" && queue.length === 0) {
      setElapsedMs(Date.now() - startedAt.current);
      setScreen("done");
    }
  }, [screen, queue]);

  /** Tap or Space: show the other side. A flipped card flips back. */
  function flip() {
    if (!current || screen !== "review") return;
    setFlipped((f) => !f);
  }

  /** Start the next queued move: slide the card out, run its change, then bring the next card in. */
  function startMove() {
    const move = moves.current.shift();
    if (!move) {
      moving.current = false;
      setSlide(null);
      return;
    }
    moving.current = true;
    const land = async () => {
      await latestActions.current[move.kind]();
      slideIn(move.dir);
    };
    // A swipe has already moved the card with the finger, so it skips the slide-out.
    if (move.fromSwipe) {
      void land();
      return;
    }
    setSlide({ dir: move.dir, phase: "out" });
    slideTimer.current = window.setTimeout(() => void land(), 160);
  }

  /** Slide the incoming card in from the side it came from, then start the next queued move. */
  function slideIn(dir: "next" | "prev") {
    moving.current = true;
    sliding.current = true;
    setSlide({ dir, phase: "in" });
    slideTimer.current = window.setTimeout(() => {
      sliding.current = false;
      startMove();
    }, 240);
  }

  /** Queue a card change. A tap during an animation runs after it, or cuts the slide-in short. Nothing is dropped. */
  function navigate(dir: "next" | "prev", kind: Move["kind"], fromSwipe = false) {
    moves.current.push({ dir, kind, fromSwipe });
    if (!moving.current) {
      startMove();
    } else if (sliding.current) {
      window.clearTimeout(slideTimer.current);
      sliding.current = false;
      startMove();
    }
  }

  function snapshot(): HistoryEntry {
    return { kind: "queue", queue, completed, reviewed, again, streaks: [...streaks.current] };
  }

  /** Cram answers only reorder this session. They never touch the FSRS schedule or the review log. */
  function cramGrade(rating: Grade) {
    if (!current) return;
    const outcome = cramOutcome(rating, streaks.current.get(current.id) ?? 0);
    setHistory((h) => [...h, snapshot()]);
    streaks.current.set(current.id, outcome.streak);
    setReviewed((n) => n + 1);
    if (rating === 1) setAgain((n) => n + 1);
    if (outcome.offset === null) setCompleted((n) => n + 1);
    setQueue((q) => {
      const rest = q.slice(1);
      if (outcome.offset === null) return rest;
      const at = Math.min(outcome.offset, rest.length);
      return [...rest.slice(0, at), q[0], ...rest.slice(at)];
    });
    setFlipped(false);
    shownAt.current = Date.now();
    if (!moving.current) slideIn("next");
  }

  /** One pass and Endless answers only reorder this session. They never touch the schedule or the review log. */
  function practiceGrade(rating: Grade) {
    if (!current) return;
    setHistory((h) => [...h, snapshot()]);
    setReviewed((n) => n + 1);
    if (rating === 1) setAgain((n) => n + 1);
    if (study === "onepass") {
      setCompleted((n) => n + 1);
      setQueue((q) => q.slice(1));
    } else {
      // Endless never runs out: every card goes back into the loop, missed ones sooner.
      setQueue((q) => {
        const rest = q.slice(1);
        const at = endlessOffset(rating, rest.length);
        return [...rest.slice(0, at), q[0], ...rest.slice(at)];
      });
    }
    setFlipped(false);
    shownAt.current = Date.now();
    if (!moving.current) slideIn("next");
  }

  async function grade(rating: Grade) {
    if (practice) {
      if (flipped && !busyRef.current) practiceGrade(rating);
      return;
    }
    if (mode === "cram") {
      if (flipped && !busyRef.current) cramGrade(rating);
      return;
    }
    if (!current || !flipped || !limits || !beginBusy()) return;
    setError("");
    try {
      const now = Date.now();
      const result = await gradeCard(current, rating, now - shownAt.current, limits.retention);
      // Learning cards due soon come back later in this same session.
      const learning = result.card.state === 1 || result.card.state === 3;
      const requeue = learning && result.card.due <= now + LEARNING_WINDOW_MS;
      setHistory((h) => [...h, { kind: "grade", step: { before: result.before, logId: result.log.id, rating } }]);
      setReviewed((n) => n + 1);
      setCompleted((n) => n + 1);
      if (rating === 1) setAgain((n) => n + 1);
      setQueue((q) => [...q.slice(1), ...(requeue ? [result.card] : [])]);
      setFlipped(false);
      shownAt.current = Date.now();
      // The next card comes in from the right, the same way as a skip.
      if (!moving.current) slideIn("next");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that review. Try again.");
    } finally {
      endBusy();
    }
  }

  /** Reverse the last step: undo a saved grade, or restore the queue as it was before a skip or cram answer. */
  async function back() {
    const last = history[history.length - 1];
    if (!last || !beginBusy()) return;
    setError("");
    try {
      if (last.kind === "grade") {
        const { step } = last;
        await undoReview(step.before, step.logId);
        const restored = step.before;
        setQueue((q) => [restored, ...q.filter((c) => c.id !== restored.id)]);
        setReviewed((n) => n - 1);
        setCompleted((n) => n - 1);
        if (step.rating === 1) setAgain((n) => n - 1);
      } else {
        setQueue(last.queue);
        setCompleted(last.completed);
        setReviewed(last.reviewed);
        setAgain(last.again);
        streaks.current = new Map(last.streaks);
      }
      setHistory((h) => h.slice(0, -1));
      setFlipped(false);
      setScreen("review");
      shownAt.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not go back. Try again.");
    } finally {
      endBusy();
    }
  }

  /** Move to the next card without grading. The skipped card goes to the back of the queue. */
  function skip() {
    if (queue.length < 2 || busyRef.current) return;
    setHistory((h) => [...h, snapshot()]);
    setQueue((q) => [...q.slice(1), q[0]]);
    setFlipped(false);
    shownAt.current = Date.now();
  }

  function resetSession(next: Mode, cards: Card[]) {
    setMode(next);
    setQueue(cards);
    setHistory([]);
    streaks.current = new Map();
    setCompleted(0);
    setReviewed(0);
    setAgain(0);
    setFlipped(false);
    startedAt.current = Date.now();
    shownAt.current = Date.now();
    setScreen(cards.length === 0 ? "empty" : "review");
  }

  async function startCram() {
    if (!beginBusy()) return;
    setError("");
    try {
      const cards = await buildCramQueue(deckId);
      if (cards.length === 0) {
        setError("This deck has no active cards to cram.");
        return;
      }
      resetSession("cram", cards);
      setCramIntro(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start cram mode.");
    } finally {
      endBusy();
    }
  }

  async function exitCram() {
    if (!limits || !beginBusy()) return;
    setError("");
    try {
      resetSession("normal", await buildQueue(deckId, limits, Date.now()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not leave cram mode.");
    } finally {
      endBusy();
    }
  }

  /** Switch to a practice mode (from an empty spaced session) or run the current one again. */
  async function startStudy(next: StudyMode) {
    if (!limits || !beginBusy()) return;
    setError("");
    try {
      const cards =
        next === "spaced"
          ? await buildQueue(deckId, limits, Date.now())
          : await buildPracticeQueue(deckId, next === "endless" ? "shuffle" : "deck");
      setStudy(next);
      resetSession("normal", cards);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the session.");
    } finally {
      endBusy();
    }
  }

  /** "Study again" on the summary: the same mode, fresh queue. */
  function studyAgain() {
    if (mode === "cram") void startCram();
    else void startStudy(study);
  }

  /** Close: Endless has no end of its own, so closing after some answers shows the summary first. */
  function close() {
    if (screen === "review" && study === "endless" && reviewed > 0) {
      setElapsedMs(Date.now() - startedAt.current);
      setScreen("done");
      return;
    }
    onExit();
  }

  async function suspend() {
    if (!current || !beginBusy()) return;
    setError("");
    try {
      await suspendCard(current.id);
      setQueue((q) => q.filter((c) => c.id !== current.id));
      setCompleted((n) => n + 1);
      setHistory([]);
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
    if (fresh) {
      setQueue((q) => q.map((c) => (c.id === id ? fresh : c)));
      setHistory((h) =>
        h.map((e) => (e.kind === "queue" ? { ...e, queue: e.queue.map((c) => (c.id === id ? fresh : c)) } : e)),
      );
    } else {
      setQueue((q) => q.filter((c) => c.id !== id));
      setHistory([]);
      setFlipped(false);
      shownAt.current = Date.now();
    }
  }

  // Once the card is picked up, stop the browser from scrolling under the finger.
  // Needs a non-passive native listener; React's onTouchMove is passive.
  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const block = (e: TouchEvent) => {
      if (pickedUp.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, [screen]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      window.clearTimeout(slideTimer.current);
    },
    [],
  );

  // Drive the slide with transitions rather than keyframes. A transition retargets when the user taps again;
  // a keyframe animation restarts from zero. The in-phase starts off-screen with no transition, then eases in.
  useLayoutEffect(() => {
    const el = slideRef.current;
    if (!el || !slide) return;
    const enterFrom = slide.dir === "next" ? 110 : -110;
    if (slide.phase === "out") {
      el.style.transition = `transform 160ms ${EASE_OUT}, opacity 160ms ${EASE_OUT}`;
      el.style.transform = `translateX(${-enterFrom}%)`;
      el.style.opacity = "0";
    } else {
      el.style.transition = "none";
      el.style.transform = `translateX(${enterFrom}%)`;
      el.style.opacity = "0";
      // Reading offsetWidth forces the start position to apply before the transition is turned back on.
      void el.offsetWidth;
      el.style.transition = `transform 240ms ${EASE_OUT}, opacity 240ms ${EASE_OUT}`;
      el.style.transform = "translateX(0)";
      el.style.opacity = "1";
    }
  }, [slide]);

  // The cram overlay takes focus so keyboard and screen-reader users can dismiss it.
  useEffect(() => {
    if (cramIntro) cramRef.current?.focus();
  }, [cramIntro]);

  // The cram overlay dismisses itself; a tap dismisses it sooner.
  useEffect(() => {
    if (!cramIntro) return;
    const t = window.setTimeout(() => setCramIntro(false), CRAM_INTRO_MS);
    return () => window.clearTimeout(t);
  }, [cramIntro]);

  // Keyboard: Space flips, 1–4 grade once the answer is visible.
  useEffect(() => {
    if (screen !== "review" || editing || cramIntro) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("input, textarea, select, [contenteditable]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " ") {
        e.preventDefault();
        flip();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (history.length > 0) navigate("prev", "back");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (queue.length >= 2) navigate("next", "skip");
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
  const cram = mode === "cram";
  const subtitle = cram ? "Not saved to schedule" : practice ? `${modeLabel(study)} · not saved` : modeLabel(study);

  const header = (
    <header className="pt-safe px-inset">
      {(screen === "loading" || screen === "review") && (
        <h1 className="sr-only">{cram ? "Cram review" : modeLabel(study)}</h1>
      )}
      <div className="flex items-center justify-between py-1">
        <BackButton onClick={close} label={study === "endless" && reviewed > 0 ? "Finish session" : "Exit review"} icon="close" />
        {screen === "review" && (
          <>
            <div className="min-w-0 text-center">
              <p className="num text-body font-semibold">
                {study === "endless" ? (
                  <span>{reviewed.toLocaleString()} seen</span>
                ) : (
                  <>
                    <span aria-hidden="true">
                      {position} / {total}
                    </span>
                    <span className="sr-only">
                      Card {position} of {total}
                    </span>
                  </>
                )}
              </p>
              <p className={`mt-0.5 truncate text-label font-medium ${cram ? "text-orange" : "text-text-secondary"}`}>
                {subtitle}
              </p>
            </div>
            {practice ? (
              <span aria-hidden="true" className="size-11 shrink-0" />
            ) : (
              <button
                type="button"
                onClick={() => void (cram ? exitCram() : startCram())}
                disabled={busy}
                aria-pressed={cram}
                aria-label={cram ? "Leave cram mode" : "Start cram mode"}
                className={`tactile flex size-11 shrink-0 items-center justify-center rounded-pill disabled:opacity-45 ${
                  cram ? "bg-orange-dot text-on-orange shadow-floating" : "glass text-icon-primary"
                }`}
              >
                <BoltIcon className="size-[18px]" />
              </button>
            )}
          </>
        )}
      </div>
      {screen === "review" && study !== "endless" && (
        <div
          role="progressbar"
          aria-label="Session progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-3 h-1.5 overflow-hidden rounded-pill bg-pill"
        >
          <div
            className={`h-full rounded-pill transition-[width] duration-500 ease-spring ${cram ? "bg-orange-dot" : "bg-progress-fill"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </header>
  );

  if (screen === "loading") {
    return (
      <div className="flex min-h-dvh flex-col">
        {header}
        {error && <p className="px-inset text-body-sm text-text-secondary">{error}</p>}
      </div>
    );
  }

  if (screen === "empty" || screen === "done") {
    const isDone = screen === "done";
    const summaryLabel = cram ? "Cram session" : modeLabel(study);
    return (
      <div className="screen-enter flex min-h-dvh flex-col">
        {header}
        <main className="flex flex-1 flex-col justify-center px-inset pb-10">
          <div className="glass-strong space-y-6 rounded-feature p-6 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-pill bg-action-primary text-action-primary-text">
              <CheckIcon className="size-6" />
            </span>
            <div>
              <p className="num text-label font-medium uppercase tracking-wider text-text-secondary">{summaryLabel}</p>
              <h1 className="mt-1 font-serif text-title">
                {isDone ? (cram ? "Cram complete" : "Session complete") : "Nothing due right now"}
              </h1>
              {deckName && <p className="mt-1 text-body text-text-secondary">{deckName}</p>}
            </div>
            {isDone ? (
              <>
                <dl className="grid grid-cols-3 gap-2.5">
                  <Stat label="Reviewed" value={reviewed.toLocaleString()} />
                  <Stat
                    label="Accuracy"
                    value={reviewed === 0 ? "–" : `${Math.round(((reviewed - again) / reviewed) * 100)}%`}
                  />
                  <Stat label="Time" value={formatDuration(elapsedMs)} />
                </dl>
                {(cram || practice) && (
                  <p className="text-body-sm text-text-secondary">Your review schedule was not changed.</p>
                )}
              </>
            ) : (
              <p className="text-body text-text-secondary">
                New and due cards show up here when they're ready. You can still practice every card now.
              </p>
            )}
            <div className="space-y-2.5">
              {isDone ? (
                <button type="button" onClick={studyAgain} disabled={busy} className={primaryButton}>
                  Study again
                </button>
              ) : (
                <button type="button" onClick={() => void startStudy("onepass")} disabled={busy} className={primaryButton}>
                  {modeLabel("onepass")} through every card
                </button>
              )}
              <button type="button" onClick={onExit} className={secondaryButton}>
                Back to deck
              </button>
              {history.length > 0 && isDone && study !== "endless" && (
                <button
                  type="button"
                  onClick={() => void back()}
                  disabled={busy}
                  className="tactile min-h-11 w-full text-body-sm font-semibold text-text-secondary"
                >
                  Go back one step
                </button>
              )}
            </div>
            {error && <p className="text-body-sm text-orange">{error}</p>}
          </div>
        </main>
      </div>
    );
  }

  if (!current || !limits) return null;

  const preview = previewIntervals(current, limits.retention, Date.now());
  /** Sub-label for a grade: the next interval, or in cram mode where the card goes in this session. */
  const hint = (rating: Grade) =>
    practice
      ? practiceHint(study as "onepass" | "endless", rating, queue.length - 1)
      : mode === "cram"
        ? cramHint(rating, streaks.current.get(current.id) ?? 0)
        : formatInterval(preview[rating]);
  /** Screen-reader text for a grade's sub-label. */
  const hintSpoken = (rating: Grade) => (practice || mode === "cram" ? hint(rating) : `next review in ${hint(rating)}`);
  const lastEntry = history[history.length - 1];
  const backLabel = lastEntry?.kind === "grade" ? "Undo last review" : "Previous card";
  const nextCard = queue[1];
  const showGradeButtons = flipped && gradeMode === "buttons";

  return (
    <div className="flex min-h-dvh flex-col">
      {header}
      <main className="flex flex-1 flex-col gap-5 overflow-x-clip px-inset pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
        <div className="relative flex min-h-80 flex-1">
        {nextCard && nextCard.id !== current.id && (
          <div
            aria-hidden="true"
            className="stack-peek glass pointer-events-none absolute inset-0 rounded-[30px]"
          />
        )}
        <div
          ref={cardRef}
          className="relative z-10 flex flex-1"
          style={
            swipeActive || phase === "held"
              ? { transition: "none" }
              : phase === "released"
                ? { opacity: 0, transition: "opacity 150ms linear" }
                : { transition: `transform 200ms ${EASE_OUT}, opacity 150ms linear` }
          }
        >
          <div ref={slideRef} className="flex flex-1">
          <div
            onClick={() => {
              if (dragged.current) dragged.current = false;
              else if (!slide) flip();
            }}
            onPointerDown={(e) => {
              dragged.current = false;
              swiping.current = false;
              swipeStart.current = busy ? null : { x: e.clientX, y: e.clientY };
              if (!flipped || busy || gradeMode === "buttons") return;
              const { clientX: x, clientY: y, pointerId, pointerType } = e;
              const el = e.currentTarget;
              const pickUp = () => {
                holdTimer.current = undefined;
                pickedUp.current = true;
                releasedRef.current = false;
                try {
                  el.setPointerCapture(pointerId);
                } catch {
                  // The pointer is already gone; the release handler cleans up.
                }
                dragStart.current = { x, y };
                const at = lastPoint.current;
                paintDrag(at.x - x, at.y - y);
                setPhase("held");
              };
              holdOrigin.current = { x, y };
              lastPoint.current = { x, y };
              // A mouse has no scroll gesture to conflict with, so it picks the card up at once.
              if (pointerType === "mouse") pickUp();
              else holdTimer.current = window.setTimeout(pickUp, HOLD_MS);
            }}
            onPointerMove={(e) => {
              const x = e.clientX;
              const y = e.clientY;
              lastPoint.current = { x, y };
              const origin = holdOrigin.current;
              if (holdTimer.current !== undefined && origin && Math.hypot(x - origin.x, y - origin.y) > HOLD_SLOP_PX) {
                // Moved before the hold finished: the user is scrolling, so the card is never picked up.
                clearHold();
              }
              if (pickedUp.current) {
                const { x: sx, y: sy } = dragStart.current;
                paintDrag(x - sx, y - sy);
                // setState bails out when the quadrant has not changed, so this re-renders only on a crossing.
                setOverQuadrant(Math.hypot(x - sx, y - sy) >= DRAG_START_PX ? quadrantAt(x, y) : null);
              }
              // A mostly-horizontal move before the card is picked up is a swipe. Vertical moves still scroll.
              const start = swipeStart.current;
              if (start && !pickedUp.current) {
                const dx = x - start.x;
                const dy = y - start.y;
                if (!swiping.current && Math.abs(dx) > DRAG_START_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
                  swiping.current = true;
                  clearHold();
                  setSwipeActive(true);
                }
                if (swiping.current) paint(`translateX(${dx}px)`);
              }
            }}
            onPointerUp={(e) => {
              clearHold();
              if (swiping.current) {
                const dx = e.clientX - (swipeStart.current?.x ?? e.clientX);
                swiping.current = false;
                swipeStart.current = null;
                dragged.current = true;
                setSwipeActive(false);
                resetCard();
                if (dx <= -SWIPE_COMMIT_PX && queue.length >= 2) navigate("next", "skip", true);
                else if (dx >= SWIPE_COMMIT_PX && history.length > 0) navigate("prev", "back", true);
                return;
              }
              if (!pickedUp.current) return;
              pickedUp.current = false;
              const { x: sx, y: sy } = dragStart.current;
              const moved = Math.hypot(e.clientX - sx, e.clientY - sy) >= DRAG_START_PX;
              setOverQuadrant(null);
              if (!moved) {
                resetCard();
                setPhase("idle");
                return;
              }
              dragged.current = true;
              releasedRef.current = true;
              // The card stays at the drop point and fades while the grade is saved.
              paintDrag(e.clientX - sx, e.clientY - sy, true);
              setPhase("released");
              void grade(quadrantAt(e.clientX, e.clientY)).finally(() => {
                releasedRef.current = false;
                resetCard();
                setPhase("idle");
              });
            }}
            onPointerCancel={() => {
              // The browser fires this when it takes the touch for scrolling.
              clearHold();
              pickedUp.current = false;
              swiping.current = false;
              swipeStart.current = null;
              setSwipeActive(false);
              setOverQuadrant(null);
              if (!releasedRef.current) {
                resetCard();
                setPhase("idle");
              }
            }}
            onContextMenu={(e) => e.preventDefault()}
            ref={sceneRef}
            className="flip-scene flex flex-1 touch-pan-y select-none"
          >
            {/* Keyed so each new card mounts face-up; otherwise the next answer would show while flipping back. */}
            <div key={`${current.id}:${reviewed}:${completed}`} className="flip-inner w-full" data-flipped={flipped}>
              <div
                aria-hidden={flipped}
                className="flip-face glass-strong absolute inset-0 flex flex-col overflow-y-auto rounded-[30px] px-6 py-6 text-center"
              >
                {deckName && <p className="num truncate text-label font-medium text-text-secondary">{deckName}</p>}
                <p className="m-auto whitespace-pre-wrap break-words py-4 font-serif text-card">{current.front}</p>
                <p className="num text-label font-medium uppercase tracking-wider text-text-secondary">Tap to flip</p>
              </div>
              <div
                aria-hidden={!flipped}
                className="flip-face flip-face-back glass-strong absolute inset-0 flex overflow-y-auto rounded-[30px] px-6 py-6 text-center"
              >
                <div className="m-auto flex w-full flex-col items-center">
                  <p className="num whitespace-pre-wrap break-words text-label font-semibold text-text-secondary">
                    {current.front}
                  </p>
                  <p className="mt-4 whitespace-pre-wrap break-words px-2 text-[1.0625rem] leading-relaxed">{current.back}</p>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
        </div>

        {showGradeButtons ? (
          <div role="group" aria-label="Grade this card" className="grid grid-cols-4 gap-2">
            {GRADES.map(({ rating, label, style }) => (
              <button
                key={rating}
                type="button"
                onClick={() => void grade(rating)}
                disabled={busy}
                aria-label={`${label}, ${hintSpoken(rating)}`}
                className={`tactile flex h-15 flex-col items-center justify-center rounded-tile px-1 disabled:opacity-45 ${style}`}
              >
                <span className="text-body-sm font-semibold leading-tight">{label}</span>
                <span aria-hidden="true" className="num mt-0.5 truncate text-label leading-tight">
                  {hint(rating)}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <>
            {flipped && (
              // Visually hidden so screen-reader and keyboard users can still grade without dragging.
              <div role="group" aria-label="Grade this card" className="sr-only">
                {GRADES.map(({ rating, label }) => (
                  <button key={rating} type="button" onClick={() => void grade(rating)} disabled={busy}>
                    {label}, {hintSpoken(rating)}
                  </button>
                ))}
              </div>
            )}
            {flipped && (
              <p aria-hidden="true" className="-my-1 text-center text-label text-text-secondary">
                Hold the card and drag it to a corner to grade it
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("prev", "back")}
                disabled={busy || history.length === 0}
                aria-label={backLabel}
                className="tactile glass flex size-12 shrink-0 items-center justify-center rounded-pill text-icon-primary disabled:opacity-45"
              >
                <ChevronLeftIcon className="size-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setEditing(true)}
                disabled={busy}
                className="tactile glass flex min-h-12 flex-1 items-center justify-center rounded-pill text-body-sm font-semibold disabled:opacity-45"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={suspend}
                disabled={busy}
                className="tactile glass flex min-h-12 flex-1 items-center justify-center rounded-pill text-body-sm font-semibold disabled:opacity-45"
              >
                Suspend
              </button>
              <button
                type="button"
                onClick={() => navigate("next", "skip")}
                disabled={busy || queue.length < 2}
                aria-label="Next card"
                className="tactile glass flex size-12 shrink-0 items-center justify-center rounded-pill text-icon-primary disabled:opacity-45"
              >
                <ChevronRightIcon className="size-[18px]" />
              </button>
            </div>
          </>
        )}
        {error && <p role="alert" className="text-body-sm text-orange">{error}</p>}
      </main>

      {/* Quadrant overlay: faint until the card is dragged over a quadrant. Sits above the card, ignores touches. */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-0 z-30 grid grid-cols-2 grid-rows-2 gap-0.5 transition-opacity duration-150 ${
          phase === "held" ? "opacity-100" : "opacity-0"
        }`}
      >
        {QUADRANTS.map(({ rating, label, activeTint }) => {
          const active = phase === "held" && overQuadrant === rating;
          return (
            <div
              key={rating}
              className={`flex items-center justify-center px-inset transition-colors duration-100 ${
                active ? activeTint : "bg-text-primary/[0.03]"
              }`}
            >
              <p
                className={`text-center font-serif text-quadrant italic ${
                  active ? "text-text-primary" : "text-text-tertiary"
                }`}
              >
                {label}
              </p>
            </div>
          );
        })}
      </div>

      {cramIntro && (
        <div
          ref={cramRef}
          role="dialog"
          aria-modal="true"
          aria-label="Cram mode activated"
          tabIndex={-1}
          onClick={() => setCramIntro(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setCramIntro(false);
            }
          }}
          className="glass-hero fixed inset-0 z-50 flex items-center justify-center overflow-hidden rounded-none border-0 outline-none"
        >
          <div className="flex max-w-120 flex-col items-center gap-6 px-inset text-center">
            <span className="cram-bolt flex size-28 items-center justify-center rounded-pill bg-orange-dot text-white">
              <BoltIcon className="size-14" />
            </span>
            <h2 className="cram-title font-serif text-title">
              Cram mode <em className="italic">on</em>
            </h2>
            <p className="cram-copy max-w-xs text-body text-hero-subtext">
              Every card in this deck will appear, weakest first. Easy cards are mixed in after every {CRAM_WEAK_RUN}{" "}
              harder ones. Your review schedule won't change.
            </p>
            <p className="cram-copy num text-label uppercase tracking-wider text-hero-subtext">Tap to start</p>
          </div>
        </div>
      )}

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
    <div className="flex min-w-0 flex-col-reverse rounded-row bg-surface-secondary px-2 py-3">
      <dt className="mt-0.5 text-label font-medium text-text-secondary">{label}</dt>
      <dd className="num text-h2 font-semibold">{value}</dd>
    </div>
  );
}
