import { useState } from "react";
import {
  ChevronDown,
  MapPin,
  CalendarClock,
  UserCheck,
  Pencil,
  Trash2,
  Paperclip,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Lightbox } from "@/components/ui/Lightbox";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/utils";
import type { Contact, ReportAttachment, VisitReport } from "@/types";

export function ReportCard({
  report,
  roomName,
  contact,
  onEdit,
  onDelete,
}: {
  report: VisitReport;
  roomName?: string;
  contact?: Contact;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [viewer, setViewer] = useState<ReportAttachment | null>(null);

  const due = report.dueDate ? new Date(report.dueDate) : null;
  const overdue =
    due != null && due.getTime() < new Date().setHours(0, 0, 0, 0);

  return (
    <div className="rounded-2xl bg-surface shadow-card">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-ink">{report.topic}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            {roomName && (
              <span className="flex items-center gap-1 text-muted">
                <MapPin size={13} /> {roomName}
              </span>
            )}
            {report.dueDate && (
              <Badge tone={overdue ? "red" : "blue"}>
                <CalendarClock size={12} /> {formatDate(report.dueDate)}
              </Badge>
            )}
            {report.attachments.length > 0 && (
              <span className="flex items-center gap-1 text-muted">
                <Paperclip size={13} /> {report.attachments.length}
              </span>
            )}
            {report.tags.map((t) => (
              <Badge key={t} tone="slate">
                #{t}
              </Badge>
            ))}
          </div>
          {!open && report.agreement && (
            <p className="mt-2 line-clamp-2 text-sm text-muted">
              {report.agreement}
            </p>
          )}
        </div>
        <ChevronDown
          size={20}
          className={cn(
            "mt-0.5 shrink-0 text-faint transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="space-y-3 border-t border-line px-4 pb-4 pt-3">
          {report.stage && <Detail label="Etap prac" value={report.stage} />}
          {report.agreement && (
            <Detail label="Ustalenie" value={report.agreement} />
          )}
          {contact && (
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <UserCheck size={15} className="text-brand-600" />
              Odpowiedzialny:{" "}
              <span className="font-medium text-ink">{contact.person}</span>
              {contact.company ? ` · ${contact.company}` : ""}
            </p>
          )}

          {report.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {report.attachments.map((a) =>
                a.mimeType.startsWith("image/") ? (
                  <button
                    key={a.id}
                    onClick={() => setViewer(a)}
                    className="h-24 w-24 overflow-hidden rounded-xl border border-line"
                  >
                    <img
                      src={a.dataUrl}
                      alt={a.name}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ) : (
                  <a
                    key={a.id}
                    href={a.dataUrl}
                    download={a.name}
                    className="flex h-24 w-24 items-center justify-center rounded-xl border border-line bg-inset px-2 text-center text-xs text-muted"
                  >
                    {a.name}
                  </a>
                )
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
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
      )}

      <Lightbox
        src={viewer?.dataUrl ?? null}
        alt={viewer?.name}
        downloadName={viewer?.name}
        onClose={() => setViewer(null)}
      />
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-faint">
        {label}
      </p>
      <p className="mt-0.5 whitespace-pre-wrap text-sm text-ink">{value}</p>
    </div>
  );
}
