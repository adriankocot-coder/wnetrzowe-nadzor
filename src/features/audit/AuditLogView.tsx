import { useEffect, useMemo, useState } from "react";
import {
  History,
  Plus,
  Pencil,
  Trash2,
  FolderKanban,
  DoorOpen,
  User,
  FileText,
  Footprints,
  Gavel,
  ListChecks,
  ClipboardCheck,
  Link2,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Select } from "@/components/ui/Input";
import { listAudit, repo, type ProjectSummary } from "@/data/repository";
import type { AuditEntry, AuditEntityType } from "@/types";
import { relativeTime } from "@/lib/utils";
import { cn } from "@/lib/cn";

const ENTITY_ICON: Record<AuditEntityType, React.ReactNode> = {
  project: <FolderKanban size={15} />,
  room: <DoorOpen size={15} />,
  contact: <User size={15} />,
  report: <FileText size={15} />,
  visit: <Footprints size={15} />,
  decision: <Gavel size={15} />,
  topic: <ListChecks size={15} />,
  acceptance: <ClipboardCheck size={15} />,
  link: <Link2 size={15} />,
};

const ACTION_META = {
  created: { icon: <Plus size={13} />, cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  updated: { icon: <Pencil size={13} />, cls: "bg-brand-500/15 text-brand-600" },
  deleted: { icon: <Trash2 size={13} />, cls: "bg-red-500/15 text-red-600 dark:text-red-400" },
};

export function AuditLogView() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listAudit(), repo.listProjects()]).then(([e, p]) => {
      setEntries(e);
      setProjects(p);
      setLoading(false);
    });
  }, []);

  const projName = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects]
  );

  const filtered = useMemo(
    () =>
      filter === "all"
        ? entries
        : entries.filter((e) => e.projectId === filter),
    [entries, filter]
  );

  // Grupowanie po dniu
  const groups = useMemo(() => {
    const map = new Map<string, AuditEntry[]>();
    for (const e of filtered) {
      const key = e.at.slice(0, 10);
      const arr = map.get(key) ?? [];
      arr.push(e);
      map.set(key, arr);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  return (
    <div className="min-h-full pb-16">
      <AppHeader title="Historia zmian" subtitle="Audit log" />

      <main className="mx-auto max-w-2xl px-4 py-4">
        <Select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="mb-4"
        >
          <option value="all">Wszystkie projekty</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>

        {loading ? (
          <p className="mt-8 text-center text-muted">Wczytywanie…</p>
        ) : filtered.length === 0 ? (
          <div className="mt-16 text-center">
            <History size={40} className="mx-auto text-faint" />
            <p className="mt-3 text-muted">Brak zarejestrowanych zmian.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map(([day, items]) => (
              <section key={day}>
                <h2 className="mb-2 px-1 text-sm font-semibold text-muted">
                  {dayLabel(day)}
                </h2>
                <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
                  {items.map((e) => (
                    <div
                      key={e.id}
                      className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0"
                    >
                      <span
                        className={cn(
                          "grid h-7 w-7 shrink-0 place-items-center rounded-full",
                          ACTION_META[e.action].cls
                        )}
                      >
                        {ACTION_META[e.action].icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[15px] text-ink">
                          <span className="text-faint">
                            {ENTITY_ICON[e.entity]}
                          </span>
                          <span className="truncate">{e.summary}</span>
                        </p>
                        <p className="text-xs text-muted">
                          {relativeTime(e.at)}
                          {filter === "all" && e.projectId
                            ? ` · ${projName.get(e.projectId) ?? ""}`
                            : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function dayLabel(day: string): string {
  const d = new Date(day + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - d.getTime()) / 86_400_000);
  if (diff === 0) return "Dzisiaj";
  if (diff === 1) return "Wczoraj";
  return d.toLocaleDateString("pl-PL", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}
