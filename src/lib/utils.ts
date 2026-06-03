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
