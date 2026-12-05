import { db } from "../db/db";

/** Internal bookkeeping keys. They describe this device, so they are never exported or imported. */
export const SETTING_KEYS = {
  lastExportAt: "lastExportAt",
  nudgeSnoozedUntil: "nudgeSnoozedUntil",
} as const;

export const BOOKKEEPING_KEYS: readonly string[] = Object.values(SETTING_KEYS);

export async function getNumberSetting(key: string): Promise<number | undefined> {
  const row = await db.settings.get(key);
  return typeof row?.value === "number" && Number.isFinite(row.value) ? row.value : undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value });
}
