import { useState } from "react";
import { exportLibrary, snoozeBackupNudge, type NudgeReason } from "../data/backup";
import { secondaryButton } from "./buttons";

interface Props {
  reason: NudgeReason;
  onChanged: () => void;
}

/** Calm reminder to back up. Shown after many reviews or about a week without an export. */
export function BackupBanner({ reason, onChanged }: Props) {
  const [busy, setBusy] = useState(false);

  const text =
    reason === "reviews"
      ? "You've done a lot of reviews since your last backup. Save a copy so nothing gets lost."
      : "It's been a week since your last backup. Save a copy so nothing gets lost.";

  async function backUp() {
    setBusy(true);
    try {
      await exportLibrary();
    } finally {
      setBusy(false);
      onChanged();
    }
  }

  async function later() {
    await snoozeBackupNudge();
    onChanged();
  }

  return (
    <section aria-label="Backup reminder" className="rounded-card bg-surface p-4 shadow-card">
      <p className="text-body">{text}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={backUp} disabled={busy} className={secondaryButton}>
          Back up now
        </button>
        <button type="button" onClick={later} disabled={busy} className={secondaryButton}>
          Later
        </button>
      </div>
    </section>
  );
}
