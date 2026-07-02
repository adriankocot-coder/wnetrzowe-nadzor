import { useEffect, useMemo, useState } from "react";
import { FileText, FileDown } from "lucide-react";
import { Fab } from "@/components/ui/Fab";
import { Button } from "@/components/ui/Button";
import { SortToggle } from "@/components/ui/SortToggle";
import { DateRangeFilter } from "@/components/ui/DateRangeFilter";
import { cn } from "@/lib/cn";
import { dateInRange, groupByMonth, monthLabel, type SortDir } from "@/lib/utils";
import { repo } from "@/data/repository";
import type { Contact, Project, Room, VisitReport } from "@/types";
import { ExportSheet } from "@/features/export/ExportSheet";
import { ReportForm } from "./ReportForm";
import { ReportCard } from "./ReportCard";
import { VisitsSection } from "./VisitsSection";

export function ReportsTab({ projectId }: { projectId: string }) {
  const [reports, setReports] = useState<VisitReport[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [project, setProject] = useState<Project | undefined>();
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [editing, setEditing] = useState<VisitReport | undefined>();
  const [tag, setTag] = useState<string | null>(null);
  const [dir, setDir] = useState<SortDir>("desc");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  async function reload() {
    const [r, rm, c, p] = await Promise.all([
      repo.listReports(projectId),
      repo.listRooms(projectId),
      repo.listContacts(projectId),
      repo.getProject(projectId),
    ]);
    setReports(r);
    setRooms(rm);
    setContacts(c);
    setProject(p);
    setLoading(false);
  }

  useEffect(() => {
    reload();
  }, [projectId]);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);
  const contactById = useMemo(
    () => new Map(contacts.map((c) => [c.id, c])),
    [contacts]
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    reports.forEach((r) => r.tags.forEach((t) => set.add(t)));
    return [...set].sort((a, b) => a.localeCompare(b, "pl"));
  }, [reports]);

  const visible = useMemo(
    () =>
      reports.filter(
        (r) =>
          (!tag || r.tags.includes(tag)) &&
          dateInRange(r.dueDate ?? r.createdAt, from, to)
      ),
    [reports, tag, from, to]
  );

  // Domyślnie grupujemy wg daty wprowadzenia (createdAt); kierunek przełączalny.
  const groups = useMemo(
    () => groupByMonth(visible, (r) => r.createdAt, dir),
    [visible, dir]
  );

  function openAdd() {
    setEditing(undefined);
    setFormOpen(true);
  }
  function openEdit(r: VisitReport) {
    setEditing(r);
    setFormOpen(true);
  }
  async function remove(r: VisitReport) {
    if (!confirm(`Usunąć raport „${r.topic}"?`)) return;
    await repo.deleteReport(r.id);
    reload();
  }

  return (
    <div className="pb-24">
      {loading ? (
        <p className="mt-8 text-center text-muted">Wczytywanie…</p>
      ) : (
        <>
          <VisitsSection projectId={projectId} />

          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">
              {visible.length}{" "}
              {visible.length === 1 ? "raport" : "raportów"}
            </span>
            {reports.length > 0 && (
              <>
                <SortToggle dir={dir} onChange={setDir} />
                <DateRangeFilter
                  from={from}
                  to={to}
                  onFrom={setFrom}
                  onTo={setTo}
                />
              </>
            )}
            <Button
              variant="secondary"
              size="sm"
              className="ml-auto"
              onClick={() => setExportOpen(true)}
            >
              <FileDown size={16} /> Eksport PDF
            </Button>
          </div>

          {reports.length === 0 ? (
            <EmptyState onAdd={openAdd} />
          ) : (
            <>
              {/* Filtr po tagach */}
              {allTags.length > 0 && (
                <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
                  <Chip active={tag === null} onClick={() => setTag(null)}>
                    Wszystkie
                  </Chip>
                  {allTags.map((t) => (
                    <Chip key={t} active={tag === t} onClick={() => setTag(t)}>
                      #{t}
                    </Chip>
                  ))}
                </div>
              )}

              {visible.length === 0 ? (
                <p className="mt-8 text-center text-faint">
                  {tag
                    ? `Brak raportów z tagiem „#${tag}".`
                    : "Brak raportów dla wybranych filtrów."}
                </p>
              ) : (
                <div className="space-y-6">
                  {groups.map(([key, items]) => (
                    <section key={key}>
                      <h2 className="mb-2 px-1 text-sm font-semibold text-muted">
                        {monthLabel(key)}
                      </h2>
                      <div className="space-y-3">
                        {items.map((r) => (
                          <ReportCard
                            key={r.id}
                            report={r}
                            roomNames={r.roomIds
                              .map((id) => roomById.get(id)?.name)
                              .filter((n): n is string => !!n)}
                            contact={
                              r.responsibleContactId
                                ? contactById.get(r.responsibleContactId)
                                : undefined
                            }
                            onEdit={() => openEdit(r)}
                            onDelete={() => remove(r)}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}

      <Fab onClick={openAdd} label="Nowy raport" />

      <ReportForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        projectId={projectId}
        rooms={rooms}
        contacts={contacts}
        initial={editing}
        onSaved={reload}
      />

      {project && (
        <ExportSheet
          open={exportOpen}
          onClose={() => setExportOpen(false)}
          project={project}
        />
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition",
        active
          ? "bg-brand-600 text-brand-ink"
          : "bg-inset text-muted hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="mt-16 text-center">
      <FileText size={40} className="mx-auto text-faint" />
      <p className="mt-3 text-muted">Brak raportów wizyt.</p>
      <button
        onClick={onAdd}
        className="mt-2 font-medium text-brand-600 underline"
      >
        Dodaj pierwszy raport
      </button>
    </div>
  );
}
