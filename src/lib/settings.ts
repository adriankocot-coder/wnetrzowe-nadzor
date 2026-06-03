import { useSyncExternalStore } from "react";
import { DEFAULT_PALETTE_ID } from "./accent";

// Ustawienia aplikacji (localStorage). Reaktywne przez useSettings().
export interface AppSettings {
  businessCardDataUrl: string | null; // plik JPG z kodem QR vCard
  paletteId: string; // wybrana paleta kolorystyczna
}

const KEY = "asystent-nadzoru/settings";
const listeners = new Set<() => void>();

function defaults(): AppSettings {
  return { businessCardDataUrl: null, paletteId: DEFAULT_PALETTE_ID };
}

function read(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    return { ...defaults(), ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return defaults();
  }
}

function write(next: AppSettings) {
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function getSettings(): AppSettings {
  return read();
}

export function setBusinessCard(dataUrl: string | null) {
  write({ ...read(), businessCardDataUrl: dataUrl });
}

export function setPalette(paletteId: string) {
  write({ ...read(), paletteId });
}

let cache = read();
export function useSettings(): AppSettings {
  return useSyncExternalStore(
    (cb) => {
      const wrapped = () => {
        cache = read();
        cb();
      };
      listeners.add(wrapped);
      return () => listeners.delete(wrapped);
    },
    () => cache,
    () => cache
  );
}
