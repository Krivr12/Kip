import { useState } from "react";
import { addCard, deleteCard, MAX_CARD_CHARS, updateCardText } from "../data/cards";
import type { Card } from "../db/db";
import { fieldEdge, primaryButton, secondaryButton } from "./buttons";
import { Sheet } from "./Sheet";

interface Props {
  deckId: string;
  /** The card being edited, or undefined to add a new one. */
  card?: Card;
  onClose: () => void;
  onSaved: () => void;
}

/** Add or edit one card. Deleting is a deliberate button here, not a swipe, so it needs no extra dialog. */
export function CardSheet({ deckId, card, onClose, onSaved }: Props) {
  const [front, setFront] = useState(card?.front ?? "");
  const [back, setBack] = useState(card?.back ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<void>, closeAfter = true) {
    setBusy(true);
    setError("");
    try {
      await task();
      onSaved();
      if (closeAfter) onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      if (card) await updateCardText(card.id, front, back);
      else await addCard(deckId, front, back);
    });

  // "Save and add another" keeps the sheet open for fast manual entry.
  const saveAndNext = () =>
    run(async () => {
      await addCard(deckId, front, back);
      setFront("");
      setBack("");
    }, false);

  const remove = () => run(() => deleteCard(card!.id));

  return (
    <Sheet title={card ? "Edit card" : "Add card"} onClose={onClose}>
      <div>
        <label htmlFor="card-front" className="text-label font-semibold text-text-secondary">
          Front
        </label>
        <textarea
          id="card-front"
          value={front}
          onChange={(e) => setFront(e.target.value)}
          maxLength={MAX_CARD_CHARS}
          rows={3}
          className={`mt-1 block w-full resize-y rounded-input bg-surface-strong p-3 outline-none ${fieldEdge}`}
        />
      </div>
      <div>
        <label htmlFor="card-back" className="text-label font-semibold text-text-secondary">
          Back
        </label>
        <textarea
          id="card-back"
          value={back}
          onChange={(e) => setBack(e.target.value)}
          maxLength={MAX_CARD_CHARS}
          rows={4}
          className={`mt-1 block w-full resize-y rounded-input bg-surface-strong p-3 outline-none ${fieldEdge}`}
        />
      </div>
      {error && (
        <p role="alert" className="text-body-sm text-orange">
          {error}
        </p>
      )}
      <button type="button" onClick={save} disabled={busy} className={primaryButton}>
        {card ? "Update card" : "Save card"}
      </button>
      {!card && (
        <button type="button" onClick={saveAndNext} disabled={busy} className={secondaryButton}>
          Save &amp; add another
        </button>
      )}
      {card && (
        <button type="button" onClick={remove} disabled={busy} className={secondaryButton}>
          Delete card
        </button>
      )}
    </Sheet>
  );
}
