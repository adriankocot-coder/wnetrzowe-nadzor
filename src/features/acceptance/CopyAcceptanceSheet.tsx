import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { repo } from "@/data/repository";
import type { Room } from "@/types";

export function CopyAcceptanceSheet({
  open,
  onClose,
  sourceAcceptanceRoomId,
  sourceRoomId,
  rooms,
  onCopied,
}: {
  open: boolean;
  onClose: () => void;
  sourceAcceptanceRoomId: string;
  sourceRoomId: string;
  rooms: Room[];
  onCopied: () => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setSelected(new Set());
  }, [open]);

  const targets = rooms.filter((r) => r.id !== sourceRoomId);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function copy() {
    if (selected.size === 0 || saving) return;
    setSaving(true);
    try {
      await repo.copyAcceptance(sourceAcceptanceRoomId, [...selected]);
      onCopied();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Kopiuj odbiór do…">
      <p className="mb-3 text-sm text-muted">
        Skopiuje statusy i uwagi (po nazwie elementu) do wybranych pomieszczeń.
        Daty odbioru nie są kopiowane.
      </p>

      {targets.length === 0 ? (
        <p className="text-sm text-faint">Brak innych pomieszczeń w projekcie.</p>
      ) : (
        <div className="space-y-2">
          {targets.map((r) => {
            const on = selected.has(r.id);
            return (
              <button
                key={r.id}
                onClick={() => toggle(r.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition",
                  on
                    ? "border-brand-500 bg-brand-500/10"
                    : "border-line bg-surface hover:bg-inset"
                )}
              >
                <span
                  className={cn(
                    "grid h-6 w-6 place-items-center rounded-md border",
                    on
                      ? "border-brand-600 bg-brand-600 text-brand-ink"
                      : "border-line"
                  )}
                >
                  {on && <Check size={16} />}
                </span>
                <span className="font-medium text-ink">{r.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex gap-2 pt-4">
        <Button variant="secondary" size="lg" className="flex-1" onClick={onClose}>
          Anuluj
        </Button>
        <Button
          size="lg"
          className="flex-1"
          disabled={selected.size === 0 || saving}
          onClick={copy}
        >
          Kopiuj ({selected.size})
        </Button>
      </div>
    </Sheet>
  );
}
