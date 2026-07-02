import type { Contact, Database } from "@/types";
import { supabase, isSupabaseConfigured } from "./supabase/client";

const KEY = "asystent-nadzoru/db/v1";
const TABLE = "app_state";

export function emptyDb(): Database {
  return {
    projects: [],
    rooms: [],
    contacts: [],
    visitReports: [],
    visits: [],
    designDecisions: [],
    openTopics: [],
    acceptanceRooms: [],
    acceptanceItems: [],
    links: [],
    auditLog: [],
  };
}

// =============================================================
//  Cache w pamięci = jedyne źródło dla repo (synchroniczne).
//  Zapisy: localStorage (offline) + opcjonalnie chmura (Supabase).
// =============================================================
let cache: Database | null = null;
let currentUserId: string | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;

// Normalizacja danych zapisanych w starszych wersjach schematu
// (baza to jeden dokument JSON, więc migracje robimy w locie przy odczycie).
// ZASADA: migracja jest ADDYTYWNA — tylko uzupełniamy brakujące, nowe pola.
// NIGDY nie usuwamy ani nie nadpisujemy istniejących wartości, więc gotowe
// projekty pozostają nienaruszone (stare pola type/role/roomId zostają w danych
// jako nieużywane — pełna odwracalność).
function migrate(db: Database): Database {
  for (const c of db.contacts as (typeof db.contacts[number] & {
    type?: string;
  })[]) {
    if (!Array.isArray(c.types)) {
      c.types = c.type ? [c.type as Contact["types"][number]] : ["other"];
    }
    if (c.types.length === 0) c.types = ["other"];
  }
  for (const r of db.visitReports as (typeof db.visitReports[number] & {
    roomId?: string | null;
  })[]) {
    if (!Array.isArray(r.roomIds)) {
      r.roomIds = r.roomId ? [r.roomId] : [];
    }
  }
  for (const d of db.designDecisions as (typeof db.designDecisions[number] & {
    roomId?: string | null;
    approvedByContactId?: string | null;
  })[]) {
    if (!Array.isArray(d.roomIds)) {
      d.roomIds = d.roomId ? [d.roomId] : [];
    }
    if (typeof d.description !== "string") d.description = "";
    if (!Array.isArray(d.approvedByContactIds)) {
      d.approvedByContactIds = d.approvedByContactId
        ? [d.approvedByContactId]
        : [];
    }
  }
  return db;
}

function readLocal(): Database {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyDb();
    return migrate({ ...emptyDb(), ...(JSON.parse(raw) as Partial<Database>) });
  } catch {
    return emptyDb();
  }
}

function writeLocal(db: Database) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Przekroczony limit localStorage — przy włączonej chmurze to ona
    // jest źródłem prawdy, więc lokalny cache może być niepełny.
  }
}

export function loadDb(): Database {
  if (!cache) cache = readLocal();
  return cache;
}

export function saveDb(db: Database): void {
  cache = db;
  writeLocal(db);
  scheduleCloudPush();
}

// Podmienia całą bazę (przywracanie kopii zapasowej). Przechodzi przez
// migrate(), więc kopia ze starszej wersji schematu też się wczyta.
export function replaceDb(data: Partial<Database>): void {
  cache = migrate({ ...emptyDb(), ...data });
  writeLocal(cache);
  scheduleCloudPush();
}

export function resetDb(): void {
  cache = emptyDb();
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

// ---------------- Synchronizacja z chmurą (opcjonalna) ----------------
function scheduleCloudPush() {
  if (!isSupabaseConfigured || !currentUserId || !cache) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(cloudPush, 800);
}

async function cloudPush() {
  if (!supabase || !currentUserId || !cache) return;
  try {
    await supabase
      .from(TABLE)
      .upsert({
        user_id: currentUserId,
        data: cache,
        updated_at: new Date().toISOString(),
      });
  } catch {
    // offline — dane zostają lokalnie, wypchną się przy następnym zapisie
  }
}

// Po zalogowaniu: pobierz dane z chmury (lub wypchnij lokalne przy 1. logowaniu).
export async function activateCloud(userId: string): Promise<void> {
  currentUserId = userId;
  if (!supabase) return;
  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select("data")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) return; // brak sieci → zostajemy na danych lokalnych
    if (data?.data) {
      cache = migrate({ ...emptyDb(), ...(data.data as Partial<Database>) });
      writeLocal(cache);
    } else {
      // pierwsze logowanie — migracja danych lokalnych do chmury
      cache = cache ?? readLocal();
      await cloudPush();
    }
  } catch {
    /* offline — tryb lokalny */
  }
}

export function deactivateCloud() {
  currentUserId = null;
  cache = null; // następny odczyt wczyta świeżo z localStorage
}
