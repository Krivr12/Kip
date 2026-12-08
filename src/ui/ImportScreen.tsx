import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createDeck } from "../data/decks";
import { MAX_IMPORT_CHARS, parseCards, type DelimiterKind } from "../import/parseCards";
import { BackButton } from "./BackButton";
import { fieldEdge, primaryButton, secondaryButton } from "./buttons";
import { FileTextIcon, TypeIcon } from "./icons";

interface Props {
  onBack: () => void;
  onCreated: (deckId: string) => void;
}

const OPTIONS: { kind: DelimiterKind; label: string }[] = [
  { kind: "auto", label: "Auto" },
  { kind: "tab", label: "Tab" },
  { kind: "comma", label: "Comma" },
  { kind: "dash", label: "Dash" },
  { kind: "colon", label: "Colon" },
  { kind: "custom", label: "Custom" },
];

const DELIMITER_NAMES: Record<string, string> = {
  tab: "tab",
  comma: "comma",
  dash: "dash",
  colon: "colon",
  custom: "custom separator",
  json: "JSON",
};

const PREVIEW_COUNT = 5;
const ISSUES_SHOWN = 5;

export function ImportScreen({ onBack, onCreated }: Props) {
  const [text, setText] = useState("");
  const [delimiter, setDelimiter] = useState<DelimiterKind>("auto");
  const [custom, setCustom] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const result = useMemo(
    () => parseCards(text, { delimiter, customDelimiter: custom }),
    [text, delimiter, custom],
  );

  const errors = result.issues.filter((i) => i.severity === "error");
  const warnings = result.issues.filter((i) => i.severity === "warning");
  const canCreate = result.cards.length > 0 && name.trim() !== "" && !busy && !(delimiter === "custom" && !custom);

  /** Radio-group keys: arrows move the selection and focus together; only the selected radio is a tab stop. */
  function onSeparatorKey(e: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const at = OPTIONS.findIndex((o) => o.kind === delimiter);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const next = OPTIONS[(at + step + OPTIONS.length) % OPTIONS.length];
    e.currentTarget.querySelector<HTMLElement>(`[data-kind="${next.kind}"]`)?.focus();
    setDelimiter(next.kind);
  }

  async function onFile(file: File | undefined) {
    if (fileInput.current) fileInput.current.value = "";
    if (!file) return;
    setError("");
    if (file.size > MAX_IMPORT_CHARS) {
      setError("That file is too large to import at once (limit 2 MB). Split it into smaller files.");
      return;
    }
    try {
      setText(await file.text());
    } catch {
      setError("Couldn't read that file.");
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase();
    setDelimiter(ext === "tsv" ? "tab" : ext === "csv" ? "comma" : "auto");
    if (!name.trim()) setName(file.name.replace(/\.[^.]+$/, "").slice(0, 200));
  }

  async function create() {
    setBusy(true);
    setError("");
    try {
      const deck = await createDeck(name, result.cards);
      onCreated(deck.id);
    } catch {
      setError("Couldn't create the deck. Nothing was saved.");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="pt-safe px-inset">
        <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center py-2">
          <BackButton onClick={onBack} />
          <h1 className="text-center text-h2 font-bold">Create a deck</h1>
        </div>
      </header>

      <main className="flex-1 space-y-4 px-inset pb-6">
        <div>
          <div className="relative min-h-44 rounded-feature border-2 border-dashed border-field-edge">
            {text === "" && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
                <FileTextIcon className="mb-1 size-7" />
                <p className="text-body font-semibold">Paste your deck here</p>
                <p className="text-body-sm text-text-secondary">One card per line, e.g. Mitosis - Cell division</p>
              </div>
            )}
            <textarea
              id="paste"
              aria-label="Paste your cards, one per line"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={7}
              spellCheck={false}
              autoCapitalize="off"
              className="relative block max-h-[40dvh] min-h-44 w-full resize-y rounded-feature bg-transparent p-4 text-text-primary"
            />
          </div>
          <div className="mt-2">
            <button type="button" onClick={() => fileInput.current?.click()} className={secondaryButton}>
              or choose a CSV, TSV or text file
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.tsv,.txt,.md,.json,text/csv,text/tab-separated-values,text/plain,application/json"
              className="hidden"
              aria-label="Choose a file to import"
              onChange={(e) => void onFile(e.target.files?.[0])}
            />
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span id="sep-label" className="text-label font-semibold text-text-secondary">
              Separator
            </span>
            {text.trim() !== "" && (
              <span className="text-caption text-text-secondary">
                {delimiter === "auto" ? "Detected" : "Using"}: {DELIMITER_NAMES[result.delimiter]}
              </span>
            )}
          </div>
          <div
            role="radiogroup"
            aria-labelledby="sep-label"
            onKeyDown={onSeparatorKey}
            className="mt-2 flex flex-wrap gap-2"
          >
            {OPTIONS.map(({ kind, label }) => {
              const selected = delimiter === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-kind={kind}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setDelimiter(kind)}
                  className={`min-h-11 rounded-pill px-4 text-label ${
                    selected ? "bg-action-primary font-semibold text-action-primary-text" : "bg-surface-secondary font-medium text-text-primary"
                  }`}
                >
                  {selected && <span aria-hidden="true">✓ </span>}
                  {label}
                </button>
              );
            })}
          </div>
          {delimiter === "custom" && (
            <div className="mt-2">
              <label htmlFor="custom-sep" className="sr-only">
                Custom separator
              </label>
              <input
                id="custom-sep"
                value={custom}
                onChange={(e) => setCustom(e.target.value.slice(0, 10))}
                placeholder="Type your separator, e.g. ;;"
                autoCapitalize="off"
                autoCorrect="off"
                className={`h-12 w-full rounded-input bg-surface px-4 placeholder:text-text-tertiary ${fieldEdge}`}
              />
            </div>
          )}
        </div>

        {text.trim() !== "" && (
          <section aria-label="Preview" className="rounded-card bg-surface p-4 shadow-card">
            <h2 className="text-body font-semibold" role="status">
              Preview ({result.cards.length.toLocaleString()} {result.cards.length === 1 ? "card" : "cards"})
            </h2>
            {result.cards.length > 0 && (
              <ul className="mt-3 space-y-2">
                {result.cards.slice(0, PREVIEW_COUNT).map((c, i) => (
                  <li key={i} className="flex gap-3 rounded-row bg-surface-secondary p-3">
                    <TypeIcon className="mt-0.5 size-4 shrink-0 text-icon-secondary" />
                    <div className="min-w-0">
                      <p className="break-words text-body font-semibold">{c.front}</p>
                      <p className="mt-0.5 line-clamp-2 break-words text-body-sm text-text-secondary">{c.back}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {result.cards.length > PREVIEW_COUNT && (
              <p className="mt-2 text-body-sm text-text-secondary">
                and {(result.cards.length - PREVIEW_COUNT).toLocaleString()} more
              </p>
            )}
            {(errors.length > 0 || warnings.length > 0) && (
              <ul className="mt-3 space-y-1 text-body-sm text-text-primary">
                {errors.slice(0, ISSUES_SHOWN).map((issue, i) => (
                  <li key={`e${i}`}>{issue.message}</li>
                ))}
                {errors.length > ISSUES_SHOWN && (
                  <li className="text-text-secondary">
                    and {(errors.length - ISSUES_SHOWN).toLocaleString()} more lines skipped. Try a different separator.
                  </li>
                )}
                {warnings.map((issue, i) => (
                  <li key={`w${i}`} className="text-text-secondary">
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
            {result.cards.length === 0 && errors.length > 0 && (
              <p className="mt-2 text-body-sm text-text-secondary">
                Each line needs a term and an answer split by a separator. Pick one above if Auto guessed wrong.
              </p>
            )}
          </section>
        )}

        <div>
          <label htmlFor="deck-name" className="text-label font-semibold text-text-secondary">
            Deck name
          </label>
          <input
            id="deck-name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 200))}
            placeholder="e.g. Biology chapter 3"
            className={`mt-1 h-12 w-full rounded-input bg-surface px-4 placeholder:text-text-tertiary ${fieldEdge}`}
          />
        </div>

        {error && (
          <p role="alert" className="text-body-sm text-text-primary">
            {error}
          </p>
        )}
      </main>

      <div className="pb-safe sticky bottom-0 bg-background px-inset pt-2">
        <button type="button" onClick={create} disabled={!canCreate} className={`${primaryButton} mb-3`}>
          {result.cards.length > 0 ? `Create Deck (${result.cards.length.toLocaleString()} cards)` : "Create Deck"}
        </button>
      </div>
    </div>
  );
}
