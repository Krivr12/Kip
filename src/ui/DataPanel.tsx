import { useCallback, useEffect, useRef, useState } from "react";
import {
  BackupError,
  clearAllData,
  exportDeckCsv,
  exportLibrary,
  importBackup,
  readBackupFile,
  summarize,
  type BackupFile,
  type ImportMode,
} from "../data/backup";
import { getStoragePersistence, type StoragePersistence } from "../data/storage";
import { db, type Deck } from "../db/db";
import { primaryButton, secondaryButton } from "./buttons";
import { Sheet } from "./Sheet";

interface Props {
  lastExportAt?: number;
  onChanged: () => void;
}

type Dialog =
  | { kind: "import"; backup: BackupFile; confirmReplace: boolean }
  | { kind: "clear"; step: 1 | 2 }
  | null;

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString(undefined, { dateStyle: "medium" });
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** Backup & data controls. Lives on the home screen until the Settings screen exists (Milestone 4). */
export function DataPanel({ lastExportAt, onChanged }: Props) {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [persistence, setPersistence] = useState<StoragePersistence>("unsupported");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setDecks(await db.decks.orderBy("name").toArray());
    setPersistence(await getStoragePersistence());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const closeDialog = useCallback(() => setDialog(null), []);

  async function run(task: () => Promise<string | void>) {
    setBusy(true);
    setMessage("");
    try {
      const result = await task();
      if (result) setMessage(result);
    } catch (err) {
      setMessage(err instanceof BackupError ? err.message : "Something went wrong. Your data was not changed.");
    } finally {
      setBusy(false);
      await refresh();
      onChanged();
    }
  }

  const onExport = () =>
    run(async () => {
      const result = await exportLibrary();
      if (result === "shared") return "Backup shared. Keep that file somewhere safe.";
      if (result === "saved") return "Backup saved to your downloads.";
    });

  const onDeckCsv = (deck: Deck) =>
    run(async () => {
      const result = await exportDeckCsv(deck.id);
      if (result !== "cancelled") return `Exported "${deck.name}".`;
    });

  async function onFilePicked(file: File | undefined) {
    if (fileInput.current) fileInput.current.value = "";
    if (!file) return;
    await run(async () => {
      const backup = await readBackupFile(file);
      setDialog({ kind: "import", backup, confirmReplace: false });
    });
  }

  async function doImport(backup: BackupFile, mode: ImportMode) {
    setDialog(null);
    await run(async () => {
      await importBackup(backup, mode);
      return mode === "replace" ? "Library replaced from backup." : "Backup merged into your library.";
    });
  }

  async function doClear() {
    setDialog(null);
    await run(async () => {
      await clearAllData();
      return "All data cleared.";
    });
  }

  return (
    <section aria-labelledby="data-heading" className="rounded-card bg-surface p-4 shadow-card">
      <h2 id="data-heading" className="text-h3 font-semibold">
        Backup & data
      </h2>
      <p className="mt-1 text-body-sm text-text-secondary">
        Everything stays on your device. A backup file is your safety net, and it isn't encrypted.
      </p>
      <p className="mt-2 text-body-sm text-text-secondary">
        Last backup: {lastExportAt ? fmtDate(lastExportAt) : "never"}
        {persistence === "persisted" && " · Storage protected"}
        {persistence === "not-persisted" && " · Your browser may clear data, so back up often"}
      </p>

      <div className="mt-4 space-y-2">
        <button type="button" onClick={onExport} disabled={busy} className={primaryButton}>
          Export backup
        </button>
        <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} className={secondaryButton}>
          Import backup
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-label="Choose a Kip backup file"
          onChange={(e) => void onFilePicked(e.target.files?.[0])}
        />
      </div>

      {decks.length > 0 && (
        <div className="mt-5">
          <h3 className="text-label font-semibold text-text-secondary">Export a deck as CSV</h3>
          <ul className="mt-2 space-y-2">
            {decks.map((deck) => (
              <li key={deck.id} className="flex items-center justify-between gap-3 rounded-row bg-surface-secondary pl-4">
                <span className="min-w-0 break-words text-body">{deck.name}</span>
                <button
                  type="button"
                  onClick={() => onDeckCsv(deck)}
                  disabled={busy}
                  aria-label={`Export ${deck.name} as CSV`}
                  className="min-h-11 shrink-0 rounded-row px-4 text-body font-semibold disabled:opacity-50"
                >
                  CSV
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5">
        <button
          type="button"
          onClick={() => setDialog({ kind: "clear", step: 1 })}
          disabled={busy}
          className="min-h-11 rounded-row px-1 text-body font-semibold text-text-primary underline disabled:opacity-50"
        >
          Clear all data
        </button>
      </div>

      <p role="status" className="mt-3 text-body-sm text-text-primary empty:hidden">
        {message}
      </p>

      {dialog?.kind === "import" && <ImportSheet dialog={dialog} setDialog={setDialog} onImport={doImport} onClose={closeDialog} />}

      {dialog?.kind === "clear" && dialog.step === 1 && (
        <Sheet title="Clear all data?" onClose={closeDialog}>
          <p className="text-body text-text-secondary">
            This removes every deck, card, review and setting from this device. Export a backup first if you might want
            them back.
          </p>
          <button type="button" onClick={() => setDialog({ kind: "clear", step: 2 })} className={primaryButton}>
            Continue
          </button>
          <button type="button" onClick={closeDialog} className={secondaryButton}>
            Cancel
          </button>
        </Sheet>
      )}

      {dialog?.kind === "clear" && dialog.step === 2 && (
        <Sheet title="This can't be undone" onClose={closeDialog}>
          <p className="text-body text-text-secondary">
            Everything will be deleted for good unless you have a backup file. Delete it all?
          </p>
          <button type="button" onClick={doClear} className={primaryButton}>
            Delete everything
          </button>
          <button type="button" onClick={closeDialog} className={secondaryButton}>
            Keep my data
          </button>
        </Sheet>
      )}
    </section>
  );
}

interface ImportSheetProps {
  dialog: Extract<NonNullable<Dialog>, { kind: "import" }>;
  setDialog: (d: Dialog) => void;
  onImport: (backup: BackupFile, mode: ImportMode) => void;
  onClose: () => void;
}

function ImportSheet({ dialog, setDialog, onImport, onClose }: ImportSheetProps) {
  const { backup, confirmReplace } = dialog;
  const s = summarize(backup);

  if (confirmReplace) {
    return (
      <Sheet title="Replace your library?" onClose={onClose}>
        <p className="text-body text-text-secondary">
          Your current decks, cards and review history will be deleted and replaced by the backup. This can't be undone.
        </p>
        <button type="button" onClick={() => onImport(backup, "replace")} className={primaryButton}>
          Replace my library
        </button>
        <button type="button" onClick={() => setDialog({ ...dialog, confirmReplace: false })} className={secondaryButton}>
          Back
        </button>
      </Sheet>
    );
  }

  return (
    <Sheet title="Import backup" onClose={onClose}>
      <p className="text-body">
        {plural(s.decks, "deck")}, {plural(s.cards, "card")} and {plural(s.reviewLogs, "review")}, backed up on{" "}
        {fmtDate(s.exportedAt)}.
      </p>
      <p className="text-body-sm text-text-secondary">
        Merge adds what's missing and keeps the newer version of anything in both. Replace makes your library match the
        backup exactly.
      </p>
      <button type="button" onClick={() => onImport(backup, "merge")} className={primaryButton}>
        Merge into my library
      </button>
      <button type="button" onClick={() => setDialog({ ...dialog, confirmReplace: true })} className={secondaryButton}>
        Replace my library…
      </button>
      <button type="button" onClick={onClose} className={secondaryButton}>
        Cancel
      </button>
    </Sheet>
  );
}
