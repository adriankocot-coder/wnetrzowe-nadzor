export function uid(): string {
  // crypto.randomUUID dostępne w przeglądarkach i Node 19+
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// "2026-06" — klucz miesiąca z daty ISO (do grupowania kart wg daty wprowadzenia).
export function monthKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("pl-PL", {
    month: "long",
    year: "numeric",
  });
}

// Czy data ISO mieści się w zakresie [from, to] (puste pola = bez ograniczenia).
export function dateInRange(
  value: string | null | undefined,
  from: string,
  to: string
): boolean {
  if (!from && !to) return true;
  if (!value) return false;
  const d = value.slice(0, 10);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

export type SortDir = "desc" | "asc";

// Grupuje pozycje po miesiącu wybranej daty, sortując grupy i pozycje
// w obrębie grupy wg kierunku (desc = najnowsze najpierw).
export function groupByMonth<T>(
  items: T[],
  getDate: (item: T) => string,
  dir: SortDir = "desc"
): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const key = monthKey(getDate(it));
    const arr = map.get(key) ?? [];
    arr.push(it);
    map.set(key, arr);
  }
  const sign = dir === "desc" ? -1 : 1;
  const entries = [...map.entries()].sort(
    (a, b) => sign * a[0].localeCompare(b[0])
  );
  for (const [, arr] of entries) {
    arr.sort((a, b) => sign * getDate(a).localeCompare(getDate(b)));
  }
  return entries;
}

export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diffMs = Date.now() - then;
  const day = 86_400_000;
  if (diffMs < 60_000) return "przed chwilą";
  if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)} min temu`;
  if (diffMs < day) return `${Math.floor(diffMs / 3_600_000)} godz. temu`;
  if (diffMs < 7 * day) return `${Math.floor(diffMs / day)} dni temu`;
  return formatDate(iso);
}
