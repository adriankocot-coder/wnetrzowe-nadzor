import { CalendarClock, UserCheck, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/utils";
import { RichContent } from "@/lib/richText";
import type { Contact, OpenTopic, OpenTopicStatus } from "@/types";
import { STATUS_META, STATUS_ORDER } from "./status";

export function TopicCard({
  topic,
  contact,
  onStatusChange,
  onEdit,
  onDelete,
}: {
  topic: OpenTopic;
  contact?: Contact;
  onStatusChange: (status: OpenTopicStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const closed = topic.status === "closed";
  const due = topic.dueDate ? new Date(topic.dueDate) : null;
  const overdue =
    !closed && due != null && due.getTime() < new Date().setHours(0, 0, 0, 0);

  return (
    <div className="rounded-2xl bg-surface p-4 shadow-card">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-sm font-bold text-faint">
          #{topic.number}
        </span>
        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              "font-semibold text-ink",
              closed && "text-faint line-through"
            )}
          >
            {topic.title}
          </h3>
          {topic.description && (
            <RichContent
              value={topic.description}
              className="mt-1 text-sm text-muted"
            />
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {contact && (
              <span className="flex items-center gap-1">
                <UserCheck size={14} /> {contact.person}
              </span>
            )}
            {topic.dueDate && (
              <Badge tone={overdue ? "red" : "slate"}>
                <CalendarClock size={12} /> {formatDate(topic.dueDate)}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Inline zmiana statusu — 1 tap ustawia status */}
      <div className="mt-3 flex gap-1.5">
        {STATUS_ORDER.map((s) => {
          const meta = STATUS_META[s];
          const active = topic.status === s;
          return (
            <button
              key={s}
              onClick={() => !active && onStatusChange(s)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition",
                active
                  ? meta.activeBg
                  : "bg-inset text-muted hover:text-ink"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  active ? "bg-white/80" : meta.dot
                )}
              />
              {meta.label}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex justify-end gap-1">
        <button
          onClick={onEdit}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted hover:bg-inset hover:text-ink"
        >
          <Pencil size={15} /> Edytuj
        </button>
        <button
          onClick={onDelete}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-500/10"
        >
          <Trash2 size={15} /> Usuń
        </button>
      </div>
    </div>
  );
}
