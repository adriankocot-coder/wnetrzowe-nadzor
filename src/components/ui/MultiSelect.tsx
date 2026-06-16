import { useState } from "react";
import { ChevronDown, Check, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface MultiSelectOption {
  id: string;
  label: string;
  sub?: string;
}

// Rozwijana lista wielokrotnego wyboru (wspólna dla pomieszczeń, osób itp.).
// Zwinięta = chipy z ×; rozwinięta = przewijana lista z checkboxami.
export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder,
  emptyText = "Brak pozycji.",
  icon,
}: {
  options: MultiSelectOption[];
  selected: string[];
  onChange: (ids: string[]) => void;
  placeholder: string;
  emptyText?: string;
  icon?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  if (options.length === 0) {
    return <p className="text-sm text-faint">{emptyText}</p>;
  }

  const selectedOpts = options.filter((o) => selected.includes(o.id));

  function toggle(id: string) {
    onChange(
      selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id]
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
      >
        <div className="flex flex-1 flex-wrap gap-1.5">
          {selectedOpts.length === 0 ? (
            <span className="text-[15px] text-faint">{placeholder}</span>
          ) : (
            selectedOpts.map((o) => (
              <span
                key={o.id}
                className="inline-flex items-center gap-1 rounded-full bg-brand-500/12 py-0.5 pl-2.5 pr-1 text-sm font-medium text-brand-700"
              >
                {o.label}
                <span
                  role="button"
                  tabIndex={-1}
                  aria-label={`Usuń ${o.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(o.id);
                  }}
                  className="grid h-4 w-4 place-items-center rounded-full hover:bg-brand-500/20"
                >
                  <X size={12} />
                </span>
              </span>
            ))
          )}
        </div>
        <ChevronDown
          size={18}
          className={cn(
            "shrink-0 text-faint transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="max-h-56 overflow-y-auto border-t border-line p-1.5">
          {options.map((o) => {
            const active = selected.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => toggle(o.id)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-inset"
              >
                <span
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded border transition",
                    active
                      ? "border-brand-600 bg-brand-600 text-brand-ink"
                      : "border-line"
                  )}
                >
                  {active && <Check size={14} />}
                </span>
                {icon && <span className="shrink-0 text-faint">{icon}</span>}
                <span className="min-w-0 text-[15px] text-ink">
                  {o.label}
                  {o.sub && <span className="text-muted"> · {o.sub}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
