/**
 * Persistent storage reduces the chance that the browser (notably Safari) evicts our IndexedDB data.
 * It is a mitigation, not a guarantee: backups are the real safety net.
 */

export type StoragePersistence = "persisted" | "not-persisted" | "unsupported";

/** Ask the browser not to evict our data. Safe to call repeatedly; does nothing once granted. */
export async function requestPersistentStorage(): Promise<StoragePersistence> {
  const storage = typeof navigator !== "undefined" ? navigator.storage : undefined;
  if (!storage?.persist) return "unsupported";
  try {
    if (await storage.persisted?.()) return "persisted";
    return (await storage.persist()) ? "persisted" : "not-persisted";
  } catch {
    return "not-persisted";
  }
}

export async function getStoragePersistence(): Promise<StoragePersistence> {
  const storage = typeof navigator !== "undefined" ? navigator.storage : undefined;
  if (!storage?.persisted) return "unsupported";
  try {
    return (await storage.persisted()) ? "persisted" : "not-persisted";
  } catch {
    return "not-persisted";
  }
}
