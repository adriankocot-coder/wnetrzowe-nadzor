import type { Database } from "@/types";
import { supabase, isSupabaseConfigured } from "./supabase/client";

const KEY = "asystent-nadzoru/db/v1";
const TABLE = "app_state";

export function emptyDb(): Database {
  return {
    projects: [],
    rooms: [],
    contacts: [],
    visitReports: [],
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

function readLocal(): Database {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyDb();
    return { ...emptyDb(), ...(JSON.parse(raw) as Partial<Database>) };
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
      cache = { ...emptyDb(), ...(data.data as Partial<Database>) };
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
