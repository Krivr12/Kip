import { useCallback, useEffect, useState } from "react";
import { getBackupStatus, type BackupStatus } from "../data/backup";
import { DataPanel } from "./DataPanel";

/** Settings tab. Backup & data lives here; review preferences are added in a later step. */
export function SettingsScreen() {
  const [backup, setBackup] = useState<BackupStatus>({});

  const refresh = useCallback(async () => {
    setBackup(await getBackupStatus());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe px-inset">
        <h1 className="py-3 text-h1 font-bold">Settings</h1>
      </header>
      <main className="flex-1 space-y-4 px-inset pb-6">
        <DataPanel lastExportAt={backup.lastExportAt} onChanged={refresh} />
      </main>
    </div>
  );
}
