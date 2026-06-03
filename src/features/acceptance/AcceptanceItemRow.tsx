import { useState } from "react";
import { ChevronDown, MessageSquare, Check, X, Trash2 } from "lucide-react";
import { Textarea, Input } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import type { AcceptanceItem, AcceptanceStatus } from "@/types";
import { ACC_STATUS_ORDER, ACC_STATUS_META } from "./status";
import { HalfCircle } from "./icons";

const ICON: Record<AcceptanceStatus, React.ReactNode> = {
  ok: <Check size={17} strokeWidth={2.5} />,
  partial: <HalfCircle size={16} />,
  no: <X size={17} strokeWidth={2.5} />,
};

export function AcceptanceItemRow({
  item,
  editing,
  onChange,
  onDelete,
}: {
  item: AcceptanceItem;
  editing?: boolean;
  onChange: (
    patch: Partial<Pick<AcceptanceItem, "status" | "notes" | "acceptedDate">>
  ) => void;
  onDelete?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [notes, setNotes] = useState(item.notes);

  const hasExtra = item.notes.trim().length > 0 || item.acceptedDate != null;

  return (
    <div className="border-b border-line/70 py-2.5 last:border-0">
      <div className="flex items-center gap-2">
        {editing && (
          <button
            onClick={onDelete}
            aria-label="Usuń pozycję"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-red-500 hover:bg-red-500/10"
          >
            <Trash2 size={16} />
          </button>
        )}
        <span className="flex-1 text-[15px] text-ink">{item.label}</span>

        {!editing && (
          <>
            <div className="flex items-center gap-1">
              {ACC_STATUS_ORDER.map((s) => {
                const meta = ACC_STATUS_META[s];
                const active = item.status === s;
                return (
                  <button
                    key={s}
                    onClick={() => onChange({ status: active ? null : s })}
                    title={meta.label}
                    aria-label={meta.label}
                    aria-pressed={active}
                    className={cn(
                      "grid h-9 w-9 place-items-center rounded-full transition",
                      active
                        ? meta.fill + " shadow-sm"
                        : "bg-inset text-faint hover:text-muted"
                    )}
                  >
                    {ICON[s]}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setExpanded((v) => !v)}
              aria-label="Uwagi / data"
              className={cn(
                "relative grid h-8 w-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-inset",
                hasExtra && "text-brand-600"
              )}
            >
              <MessageSquare size={16} />
              {hasExtra && (
                <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-brand-500" />
              )}
              <ChevronDown
                size={12}
                className={cn(
                  "absolute -bottom-0.5 right-0 transition-transform",
                  expanded && "rotate-180"
                )}
              />
            </button>
          </>
        )}
      </div>

      {expanded && !editing && (
        <div className="mt-2 space-y-2 rounded-xl bg-inset p-3">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => notes !== item.notes && onChange({ notes })}
            placeholder="Uwagi…"
            className="min-h-[60px]"
          />
          <label className="flex items-center gap-2 text-sm text-muted">
            <span className="shrink-0">Data odbioru:</span>
            <Input
              type="date"
              value={item.acceptedDate ?? ""}
              onChange={(e) => onChange({ acceptedDate: e.target.value || null })}
              className="h-10"
            />
          </label>
        </div>
      )}
    </div>
  );
}
