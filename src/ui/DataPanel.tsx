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
import { getBooleanSetting, PREF_KEYS, setSetting } from "../data/settings";
import { getStoragePersistence, type StoragePersistence } from "../data/storage";
import { db, type Deck } from "../db/db";
import { dangerButton, primaryButton, secondaryButton, tintButton } from "./buttons";
import { SettingsGroup } from "./SettingsGroup";
import { Sheet } from "./Sheet";
import { Toggle } from "./Toggle";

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

/** Backup & data controls. Shown on the Settings screen. */
export function DataPanel({ lastExportAt, onChanged }: Props) {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [persistence, setPersistence] = useState<StoragePersistence>("unsupported");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reminder, setReminder] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setDecks(await db.decks.orderBy("name").toArray());
    setPersistence(await getStoragePersistence());
    setReminder((await getBooleanSetting(PREF_KEYS.backupReminder)) !== false);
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
    <SettingsGroup title="Backup">
      <div className="space-y-3 p-3">
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onExport} disabled={busy} className={tintButton}>
            Export library
          </button>
          <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} className={tintButton}>
            Import library
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-label="Choose a Kip backup file"
          onChange={(e) => void onFilePicked(e.target.files?.[0])}
        />
        <p className="px-1 text-label text-text-secondary">
          A backup file is your safety net, and it isn't encrypted.
          {persistence === "persisted" && " Storage is protected on this device."}
          {persistence === "not-persisted" && " Your browser may clear data, so back up often."}
        </p>
        <p role="status" className="px-1 text-body-sm font-semibold empty:hidden">
          {message}
        </p>
      </div>
      <div className="flex min-h-13 items-center justify-between gap-3 px-4 text-body-sm">
        <span className="text-text-secondary">Last backup</span>
        <span className="num font-semibold">{lastExportAt ? fmtDate(lastExportAt) : "Never"}</span>
      </div>
      <Toggle
        label="Backup reminder"
        description="A gentle nudge on Home when it's been a while"
        checked={reminder}
        onChange={(on) => {
          setReminder(on);
          void setSetting(PREF_KEYS.backupReminder, on).then(onChanged);
        }}
      />

      {decks.length > 0 && (
        <div className="px-4 py-3">
          <h3 className="text-body font-semibold">Export a deck as CSV</h3>
          <ul className="mt-2 space-y-2">
            {decks.map((deck) => (
              <li key={deck.id} className="flex items-center justify-between gap-3 rounded-row bg-surface-secondary pl-4">
                <span className="min-w-0 break-words text-body-sm">{deck.name}</span>
                <button
                  type="button"
                  onClick={() => onDeckCsv(deck)}
                  disabled={busy}
                  aria-label={`Export ${deck.name} as CSV`}
                  className="tactile num min-h-11 shrink-0 rounded-row px-4 text-label font-semibold disabled:opacity-45"
                >
                  CSV
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={() => setDialog({ kind: "clear", step: 1 })}
        disabled={busy}
        className="flex min-h-13 w-full items-center px-4 text-left text-body font-semibold text-orange disabled:opacity-45"
      >
        Clear all data
      </button>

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
          <button type="button" onClick={doClear} className={dangerButton}>
            Delete everything
          </button>
          <button type="button" onClick={closeDialog} className={secondaryButton}>
            Keep my data
          </button>
        </Sheet>
      )}
    </SettingsGroup>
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
        <button type="button" onClick={() => onImport(backup, "replace")} className={dangerButton}>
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
