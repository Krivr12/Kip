import { useCallback, useEffect, useState } from "react";
import { exportDeckCsv } from "../data/backup";
import { deleteDeck, duplicateDeck, renameDeck, resetDeckProgress } from "../data/decks";
import { db, type Card, type Deck } from "../db/db";
import { BackButton } from "./BackButton";
import { CardSheet } from "./CardSheet";
import { dangerButton, iconButton, primaryButton, secondaryButton, sectionTitle, textField } from "./buttons";
import { DeckCarousel } from "./DeckCarousel";
import { DeckStats } from "./DeckStats";
import { MoreIcon, PlayIcon, PlusIcon, SlidersIcon } from "./icons";
import { ModeSheet } from "./ModeSheet";
import { Sheet } from "./Sheet";
import { DEFAULT_STUDY_MODE, type StudyMode } from "./studyModes";

interface Props {
  deckId: string;
  onBack: () => void;
  onStudy: (mode: StudyMode) => void;
  onOpenDeck: (deckId: string) => void;
}

const PAGE = 100;
const CAROUSEL_MAX = 20;

type Dialog = "actions" | "rename" | "reset" | "delete" | "modes" | null;

const formatDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

function statusLabel(card: Card): string {
  if (card.status === "suspended") return "Suspended";
  if (card.state === 0) return "New";
  if (card.state === 2) return "Review";
  return "Learning";
}

/** Deck detail: compact card preview, progress, the full card list, and a sticky Study button. */
export function DeckScreen({ deckId, onBack, onStudy, onOpenDeck }: Props) {
  const [deck, setDeck] = useState<Deck | null | undefined>(undefined);
  const [cards, setCards] = useState<Card[]>([]);
  const [visible, setVisible] = useState(PAGE);
  const [editing, setEditing] = useState<Card | "new" | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [condensed, setCondensed] = useState(false);

  const load = useCallback(async () => {
    const [d, list] = await Promise.all([db.decks.get(deckId), db.cards.where("deckId").equals(deckId).toArray()]);
    list.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
    setDeck(d ?? null);
    setCards(list);
  }, [deckId]);

  useEffect(() => {
    void load();
  }, [load]);

  // The preview condenses slightly once the page scrolls, so the stats and card list take focus.
  useEffect(() => {
    const onScroll = () => setCondensed(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeDialog = useCallback(() => {
    setDialog(null);
    setError("");
  }, []);
  const closeSheet = useCallback(() => setEditing(null), []);

  async function run(task: () => Promise<void>, fallback: string) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      setBusy(false);
    }
  }

  const saveName = () =>
    run(async () => {
      await renameDeck(deckId, nameDraft);
      closeDialog();
      await load();
    }, "Could not rename the deck.");

  const confirmDelete = () =>
    run(async () => {
      await deleteDeck(deckId);
      onBack();
    }, "Could not delete the deck. Nothing was changed.");

  const confirmReset = () =>
    run(async () => {
      await resetDeckProgress(deckId);
      closeDialog();
      setMessage("Progress reset. Every card is new again.");
      await load();
    }, "Could not reset the deck. Nothing was changed.");

  const duplicate = () =>
    run(async () => {
      const copy = await duplicateDeck(deckId);
      closeDialog();
      onOpenDeck(copy.id);
    }, "Could not duplicate the deck.");

  const exportCsv = () =>
    run(async () => {
      const result = await exportDeckCsv(deckId);
      closeDialog();
      if (result !== "cancelled") setMessage(`Exported “${deck?.name ?? "deck"}” as CSV.`);
    }, "Could not export the deck.");

  if (deck === null) {
    return (
      <div className="pt-safe px-inset">
        <BackButton onClick={onBack} />
        <p className="py-4 text-body">This deck no longer exists.</p>
      </div>
    );
  }

  const activeCount = cards.filter((c) => c.status === "active").length;
  const actionRow = "tactile glass flex min-h-13 w-full items-center rounded-row px-4 text-left text-body font-medium";

  return (
    <div className="screen-enter flex min-h-dvh flex-col">
      <header className="pt-safe px-inset">
        <div className="flex items-center justify-between py-1">
          <BackButton onClick={onBack} label="Back to decks" />
          <button
            type="button"
            onClick={() => setDialog("actions")}
            aria-label="Deck actions"
            aria-haspopup="dialog"
            className={iconButton}
          >
            <MoreIcon className="size-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-5 px-inset pt-3 pb-dock">
        {cards.length > 0 && (
          <div
            className="origin-top transition-[transform,opacity] duration-300 ease-spring"
            style={condensed ? { transform: "scale(0.96)", opacity: 0.88 } : undefined}
          >
            <DeckCarousel key={deckId} cards={cards.slice(0, CAROUSEL_MAX)} />
          </div>
        )}

        <div>
          <h1 className="break-words font-serif text-[2.125rem] leading-tight">{deck?.name ?? ""}</h1>
          <p className="num mt-0.5 text-label text-text-secondary">
            {deck ? `Created ${formatDate(deck.createdAt)} · ` : ""}
            {cards.length.toLocaleString()} {cards.length === 1 ? "card" : "cards"}
          </p>
        </div>

        <p role="status" className="glass rounded-row px-4 py-3 text-body-sm font-semibold empty:hidden">
          {message}
        </p>

        {cards.length > 0 && <DeckStats cards={cards} />}

        <section aria-label="All cards" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className={sectionTitle}>Cards</h2>
            <button
              type="button"
              onClick={() => setEditing("new")}
              className="tactile glass flex min-h-11 items-center gap-1.5 rounded-pill px-4 text-body-sm font-semibold"
            >
              <PlusIcon className="size-4" />
              Add card
            </button>
          </div>
          {cards.length === 0 ? (
            <p className="glass rounded-card p-4 text-body text-text-secondary">No cards yet. Add your first one.</p>
          ) : (
            <ul className="space-y-2.5">
              {cards.slice(0, visible).map((card) => (
                <li key={card.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(card)}
                    aria-label={`Edit card: ${card.front.slice(0, 60)}`}
                    className="tactile glass block w-full rounded-row px-4 py-3.5 text-left"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="line-clamp-2 min-w-0 break-words font-serif text-h2">{card.front}</span>
                      <span className="num mt-0.5 shrink-0 rounded-pill bg-pill px-2.5 py-0.5 text-label text-text-secondary">
                        {statusLabel(card)}
                      </span>
                    </span>
                    <span className="mt-1 line-clamp-2 block break-words text-body-sm text-text-secondary">{card.back}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {cards.length > visible && (
            <button type="button" onClick={() => setVisible((v) => v + PAGE)} className={secondaryButton}>
              Show more
            </button>
          )}
        </section>
      </main>

      <div className="bottom-scrim fixed inset-x-0 bottom-0 z-30 mx-auto max-w-120 px-inset pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onStudy(DEFAULT_STUDY_MODE)}
            disabled={activeCount === 0}
            className={`${primaryButton} min-h-13 shadow-floating`}
          >
            <PlayIcon className="size-3.5" />
            Study
          </button>
          <button
            type="button"
            onClick={() => setDialog("modes")}
            disabled={activeCount === 0}
            aria-label="Choose study mode"
            className="tactile glass-strong flex size-13 shrink-0 items-center justify-center rounded-pill text-icon-primary disabled:opacity-45"
          >
            <SlidersIcon className="size-5" />
          </button>
        </div>
      </div>

      {dialog === "actions" && (
        <Sheet title={deck?.name ?? "Deck"} onClose={closeDialog}>
          <button type="button" disabled={busy} onClick={() => void exportCsv()} className={actionRow}>
            Export as CSV
          </button>
          <button type="button" disabled={busy} onClick={() => void duplicate()} className={actionRow}>
            Duplicate
          </button>
          <button
            type="button"
            onClick={() => {
              setNameDraft(deck?.name ?? "");
              setDialog("rename");
            }}
            className={actionRow}
          >
            Rename
          </button>
          <button type="button" onClick={() => setDialog("reset")} className={`${actionRow} font-semibold text-orange`}>
            Reset progress
          </button>
          <button type="button" onClick={() => setDialog("delete")} className={`${actionRow} font-semibold text-orange`}>
            Delete deck
          </button>
          <p role="alert" className="text-body-sm text-orange empty:hidden">
            {error}
          </p>
        </Sheet>
      )}

      {dialog === "modes" && (
        <ModeSheet
          onClose={closeDialog}
          onPick={(mode) => {
            setDialog(null);
            onStudy(mode);
          }}
        />
      )}

      {dialog === "rename" && (
        <Sheet title="Rename deck" onClose={closeDialog}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void saveName();
            }}
          >
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              aria-label="Deck name"
              maxLength={200}
              autoFocus
              className={textField}
            />
            <p role="alert" className="text-body-sm text-orange empty:hidden">
              {error}
            </p>
            <button type="submit" disabled={busy || !nameDraft.trim()} className={primaryButton}>
              Save
            </button>
          </form>
        </Sheet>
      )}

      {dialog === "reset" && (
        <Sheet title="Reset progress?" onClose={closeDialog}>
          <p className="text-body text-text-secondary">
            All {cards.length.toLocaleString()} {cards.length === 1 ? "card" : "cards"} in “{deck?.name}” go back to New
            and start their schedule over. Your review history stays in Stats. This can't be undone.
          </p>
          <p role="alert" className="text-body-sm text-orange empty:hidden">
            {error}
          </p>
          <button type="button" disabled={busy} onClick={() => void confirmReset()} className={dangerButton}>
            Reset progress
          </button>
          <button type="button" onClick={closeDialog} className={secondaryButton}>
            Cancel
          </button>
        </Sheet>
      )}

      {dialog === "delete" && (
        <Sheet title="Delete this deck?" onClose={closeDialog}>
          <p className="text-body text-text-secondary">
            “{deck?.name}” and its {cards.length.toLocaleString()} {cards.length === 1 ? "card" : "cards"} and review
            history will be removed from this device. This can't be undone.
          </p>
          <p role="alert" className="text-body-sm text-orange empty:hidden">
            {error}
          </p>
          <button type="button" disabled={busy} onClick={() => void confirmDelete()} className={dangerButton}>
            Delete deck
          </button>
          <button type="button" onClick={closeDialog} className={secondaryButton}>
            Cancel
          </button>
        </Sheet>
      )}

      {editing && (
        <CardSheet
          deckId={deckId}
          card={editing === "new" ? undefined : editing}
          onClose={closeSheet}
          onSaved={load}
        />
      )}
    </div>
  );
}
