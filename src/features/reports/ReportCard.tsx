import { useState } from "react";
import {
  ChevronDown,
  CalendarClock,
  UserCheck,
  Pencil,
  Trash2,
  Paperclip,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Lightbox } from "@/components/ui/Lightbox";
import { RoomTags, SectionLabel } from "@/components/ui/CardParts";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/utils";
import { RichContent, richToPlain } from "@/lib/richText";
import type { Contact, ReportAttachment, VisitReport } from "@/types";

export function ReportCard({
  report,
  roomNames,
  contact,
  onEdit,
  onDelete,
}: {
  report: VisitReport;
  roomNames?: string[];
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
    <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <div className="min-w-0 flex-1">
          <RoomTags names={roomNames ?? []} className="mb-1.5" />
          <h3 className="font-semibold text-ink">{report.topic}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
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
              {richToPlain(report.agreement)}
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
          {report.stage && (
            <div>
              <SectionLabel>Etap prac</SectionLabel>
              <RichContent value={report.stage} className="text-sm text-ink" />
            </div>
          )}
          {report.agreement && (
            <div className="rounded-xl bg-inset p-3">
              <SectionLabel>Ustalenie</SectionLabel>
              <RichContent
                value={report.agreement}
                className="text-sm text-ink"
              />
            </div>
          )}
          {contact && (
            <div>
              <SectionLabel>Odpowiedzialny</SectionLabel>
              <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                <UserCheck size={15} className="shrink-0 text-brand-600" />
                {contact.person}
              </p>
              {contact.company && (
                <p className="mt-0.5 pl-[21px] text-sm text-muted">
                  {contact.company}
                </p>
              )}
            </div>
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
