import { MapPin, CalendarClock, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import type { Contact, DesignDecision } from "@/types";

export function DecisionCard({
  decision,
  roomName,
  approver,
  onEdit,
  onDelete,
}: {
  decision: DesignDecision;
  roomName?: string;
  approver?: Contact;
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
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge tone="blue">
              <CalendarClock size={12} /> {formatDate(decision.date)}
            </Badge>
            {roomName && (
              <span className="flex items-center gap-1 text-muted">
                <MapPin size={13} /> {roomName}
              </span>
            )}
          </div>

          <p className="mt-2 whitespace-pre-wrap text-[15px] text-ink">
            {decision.decision}
          </p>

          {decision.reason && (
            <p className="mt-1.5 text-sm text-muted">
              <span className="font-medium text-ink">Powód: </span>
              {decision.reason}
            </p>
          )}

          {approver && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={15} />
              Zatwierdził:{" "}
              <span className="font-medium">{approver.person}</span>
            </p>
          )}
        </div>
      </div>

      <div className="mt-2 flex justify-end gap-2">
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
