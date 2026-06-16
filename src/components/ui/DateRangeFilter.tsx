import { useState } from "react";
import { CalendarRange, X } from "lucide-react";
import { Input } from "./Input";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/cn";

// Filtr zakresu dat (Od–Do) jako zwijany przycisk + panel.
export function DateRangeFilter({
  from,
  to,
  onFrom,
  onTo,
}: {
  from: string;
  to: string;
  onFrom: (v: string) => void;
  onTo: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = Boolean(from || to);

  const label = active
    ? `${from ? formatDate(from) : "…"} – ${to ? formatDate(to) : "…"}`
    : "Data";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition",
          active
            ? "border-brand-600 bg-brand-500/10 text-brand-700"
            : "border-line bg-surface text-muted hover:text-ink"
        )}
      >
        <CalendarRange size={15} />
        {label}
        {active && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Wyczyść filtr dat"
            onClick={(e) => {
              e.stopPropagation();
              onFrom("");
              onTo("");
              setOpen(false);
            }}
            className="grid h-4 w-4 place-items-center rounded-full hover:bg-brand-500/20"
          >
            <X size={12} />
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-64 rounded-xl border border-line bg-surface p-3 shadow-pop">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">
                Od
              </span>
              <Input
                type="date"
                value={from}
                onChange={(e) => onFrom(e.target.value)}
                className="h-10"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">
                Do
              </span>
              <Input
                type="date"
                value={to}
                onChange={(e) => onTo(e.target.value)}
                className="h-10"
              />
            </label>
          </div>
          <div className="mt-2 flex justify-between">
            <button
              type="button"
              onClick={() => {
                onFrom("");
                onTo("");
              }}
              className="text-sm font-medium text-muted hover:text-ink"
            >
              Wyczyść
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-brand-600"
            >
              Gotowe
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
