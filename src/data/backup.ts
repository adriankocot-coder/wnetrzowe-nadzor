import type { Database } from "@/types";
import { loadDb, replaceDb } from "./storage";

// =============================================================
//  Automatyczne kopie zapasowe projektów.
//  Snapshot całej bazy trafia do IndexedDB (osobno od localStorage,
//  bez jego limitu ~5 MB — załączniki zdjęciowe potrafią dużo ważyć).
//  Kopia powstaje co 12 godzin, trzymamy ostatnie 14 (~tydzień).
// =============================================================

const IDB_NAME = "asystent-nadzoru-backups";
const STORE = "backups";
const LAST_KEY = "asystent-nadzoru/last-backup-at";
const BACKUP_EVERY_MS = 12 * 60 * 60 * 1000; // 12 h
const CHECK_EVERY_MS = 60 * 60 * 1000; // sprawdzaj co godzinę
const KEEP_LAST = 14;

export interface BackupMeta {
  at: string; // ISO — klucz rekordu
  projectCount: number;
  sizeBytes: number;
}

interface BackupEntry extends BackupMeta {
  data: Database;
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: "at" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function allEntries(): Promise<BackupEntry[]> {
  const idb = await openIdb();
  try {
    const store = idb.transaction(STORE, "readonly").objectStore(STORE);
    const entries = await new Promise<BackupEntry[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as BackupEntry[]);
      req.onerror = () => reject(req.error);
    });
    return entries.sort((a, b) => b.at.localeCompare(a.at));
  } finally {
    idb.close();
  }
}

export async function listBackups(): Promise<BackupMeta[]> {
  const entries = await allEntries();
  return entries.map(({ at, projectCount, sizeBytes }) => ({
    at,
    projectCount,
    sizeBytes,
  }));
}

export async function getBackup(at: string): Promise<Database | null> {
  const idb = await openIdb();
  try {
    const store = idb.transaction(STORE, "readonly").objectStore(STORE);
    const entry = await new Promise<BackupEntry | undefined>(
      (resolve, reject) => {
        const req = store.get(at);
        req.onsuccess = () => resolve(req.result as BackupEntry | undefined);
        req.onerror = () => reject(req.error);
      }
    );
    return entry?.data ?? null;
  } finally {
    idb.close();
  }
}

// Tworzy kopię bieżącego stanu bazy i przycina historię do KEEP_LAST.
export async function createBackup(): Promise<BackupMeta> {
  const db = loadDb();
  const json = JSON.stringify(db);
  const entry: BackupEntry = {
    at: new Date().toISOString(),
    projectCount: db.projects.length,
    sizeBytes: new Blob([json]).size,
    data: JSON.parse(json) as Database, // głęboka kopia — snapshot, nie referencja
  };

  const idb = await openIdb();
  try {
    const tx = idb.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    store.put(entry);
    await txDone(tx);
  } finally {
    idb.close();
  }

  // Przytnij najstarsze poza limitem.
  const metas = await listBackups();
  if (metas.length > KEEP_LAST) {
    const idb2 = await openIdb();
    try {
      const tx = idb2.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      for (const m of metas.slice(KEEP_LAST)) store.delete(m.at);
      await txDone(tx);
    } finally {
      idb2.close();
    }
  }

  try {
    localStorage.setItem(LAST_KEY, entry.at);
  } catch {
    /* ignore */
  }
  return entry;
}

// Przywraca wskazaną kopię jako bieżącą bazę.
export async function restoreBackup(at: string): Promise<boolean> {
  const data = await getBackup(at);
  if (!data) return false;
  replaceDb(data);
  return true;
}

function lastBackupAt(): number {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (!raw) return 0;
    const t = new Date(raw).getTime();
    return Number.isNaN(t) ? 0 : t;
  } catch {
    return 0;
  }
}

async function backupIfDue(): Promise<void> {
  if (Date.now() - lastBackupAt() < BACKUP_EVERY_MS) return;
  const db = loadDb();
  if (db.projects.length === 0) return; // nie archiwizujemy pustej bazy
  try {
    await createBackup();
  } catch {
    // brak IndexedDB / tryb prywatny — spróbujemy przy kolejnym sprawdzeniu
  }
}

// Uruchamia harmonogram: pierwsza kontrola chwilę po starcie (żeby zdążyła
// wczytać się chmura po zalogowaniu), potem co godzinę. Kopia powstaje
// tylko, gdy od poprzedniej minęło ≥ 12 h.
export function initAutoBackup(): void {
  if (typeof indexedDB === "undefined") return;
  setTimeout(backupIfDue, 20_000);
  setInterval(backupIfDue, CHECK_EVERY_MS);
}
