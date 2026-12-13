import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createDeck } from "../data/decks";
import { MAX_IMPORT_CHARS, parseCards, type DelimiterKind } from "../import/parseCards";
import { BackButton } from "./BackButton";
import { primaryButton, textField } from "./buttons";
import { CheckIcon, FileTextIcon, TypeIcon } from "./icons";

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

  const pill = (selected: boolean) =>
    `tactile min-h-11 rounded-pill px-4 text-body-sm ${
      selected ? "bg-action-primary font-semibold text-action-primary-text" : "glass font-medium text-text-primary"
    }`;

  return (
    <div className="screen-enter flex min-h-dvh flex-col">
      <header className="pt-safe px-inset">
        <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center py-1">
          <BackButton onClick={onBack} />
          <h1 className="text-center font-serif text-h1">Create a deck</h1>
        </div>
      </header>

      <main className="flex-1 space-y-5 px-inset pt-4 pb-dock">
        <div className="rounded-feature border-2 border-dashed border-field-edge bg-surface p-4 shadow-card">
          <div className="flex items-center gap-2">
            <FileTextIcon className="size-4 text-icon-secondary" />
            <label htmlFor="paste" className="text-label font-semibold text-text-secondary">
              Paste your deck here
            </label>
          </div>
          <textarea
            id="paste"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            spellCheck={false}
            autoCapitalize="off"
            placeholder={"One card per line, e.g.\nMitosis - Cell division\nOsmosis - Water diffusion"}
            className="mt-2 block max-h-[40dvh] min-h-36 w-full resize-y bg-transparent leading-relaxed outline-none"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 border-t border-divider-subtle pt-2 text-label text-text-secondary">
            <span role="status" className="num font-medium">
              {result.cards.length.toLocaleString()} {result.cards.length === 1 ? "card" : "cards"} detected
            </span>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="min-h-11 font-semibold text-text-primary underline underline-offset-2"
            >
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
            <span id="sep-label" className="text-body-sm font-semibold text-text-secondary">
              Separator
            </span>
            {text.trim() !== "" && (
              <span className="text-label text-text-secondary">
                {delimiter === "auto" ? "Detected" : "Using"}: {DELIMITER_NAMES[result.delimiter]}
              </span>
            )}
          </div>
          <div role="radiogroup" aria-labelledby="sep-label" onKeyDown={onSeparatorKey} className="mt-2 flex flex-wrap gap-2">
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
                  className={pill(selected)}
                >
                  {selected && <CheckIcon className="mr-1 inline size-3.5 align-[-2px]" />}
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
                className={textField}
              />
            </div>
          )}
        </div>

        {text.trim() !== "" && (
          <section aria-label="Preview" className="glass rounded-feature p-4">
            <h2 className="font-serif text-section">
              Preview <span className="num font-sans text-label text-text-secondary">({result.cards.length.toLocaleString()})</span>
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
          <label htmlFor="deck-name" className="text-body-sm font-semibold text-text-secondary">
            Deck name
          </label>
          <input
            id="deck-name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 200))}
            placeholder="e.g. Biology chapter 3"
            className={`mt-2 ${textField}`}
          />
        </div>

        {error && (
          <p role="alert" className="text-body-sm text-orange">
            {error}
          </p>
        )}
      </main>

      <div className="bottom-scrim fixed inset-x-0 bottom-0 z-30 mx-auto max-w-120 px-inset pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={create} disabled={!canCreate} className={`${primaryButton} pointer-events-auto min-h-13 shadow-floating`}>
          {result.cards.length > 0 ? `Create deck (${result.cards.length.toLocaleString()} cards)` : "Create deck"}
        </button>
      </div>
    </div>
  );
}
