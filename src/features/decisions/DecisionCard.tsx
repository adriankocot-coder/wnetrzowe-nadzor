import { CalendarClock, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { RoomTags, SectionLabel } from "@/components/ui/CardParts";
import { formatDate } from "@/lib/utils";
import { RichContent } from "@/lib/richText";
import type { Contact, DesignDecision } from "@/types";

export function DecisionCard({
  decision,
  roomNames,
  approvers,
  onEdit,
  onDelete,
}: {
  decision: DesignDecision;
  roomNames?: string[];
  approvers?: Contact[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="rounded-2xl bg-surface p-4 shadow-card">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/12 text-brand-600">
          <span className="text-base font-bold leading-none">
            {decision.number}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue">
              <CalendarClock size={12} /> {formatDate(decision.date)}
            </Badge>
            <RoomTags names={roomNames ?? []} />
          </div>

          {/* Decyzja — główne, wyraźne sformułowanie */}
          <RichContent
            value={decision.decision}
            className="mt-2 text-[15px] font-medium text-ink"
          />

          {/* Opis — oddzielony wizualnie blok */}
          {decision.description && (
            <div className="mt-3 rounded-xl bg-inset p-3">
              <SectionLabel>Opis</SectionLabel>
              <RichContent
                value={decision.description}
                className="text-sm text-ink"
              />
            </div>
          )}

          {/* Powód — osobna, opisana sekcja */}
          {decision.reason && (
            <div className="mt-3">
              <SectionLabel>Powód</SectionLabel>
              <p className="whitespace-pre-wrap text-sm text-muted">
                {decision.reason}
              </p>
            </div>
          )}

          {approvers && approvers.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-x-1.5 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={15} className="shrink-0" />
              {approvers.length === 1 ? "Zatwierdził:" : "Zatwierdzili:"}{" "}
              <span className="font-medium">
                {approvers.map((a) => a.person).join(", ")}
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <button
          onClick={onEdit}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-inset hover:text-ink"
        >
          <Pencil size={15} /> Edytuj
        </button>
        <button
          onClick={onDelete}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10"
        >
          <Trash2 size={15} /> Usuń
        </button>
      </div>
    </div>
  );
}
