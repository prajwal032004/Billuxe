import { download, today } from "./format";
import { actions } from "./store";

export const STORAGE_NOTE = "Your work is saved in this browser only, with no server copy. If you clear the cache or site data, it's gone, so keep a backup file.";
const KEY = "bc-backup-at";
export function saveBackup() {
  download(`Billcraft backup ${today()}.json`, JSON.stringify(actions().data), "application/json");
  try { localStorage.setItem(KEY, String(Date.now())); } catch { /* storage blocked */ }
  actions().toast("Backup downloaded");
}
/** Days since the last backup file, or null if there has never been one. */
export const backupAge = () => { try { const t = +(localStorage.getItem(KEY) ?? 0); return t ? Math.floor((Date.now() - t) / 864e5) : null; } catch { return null; } };
