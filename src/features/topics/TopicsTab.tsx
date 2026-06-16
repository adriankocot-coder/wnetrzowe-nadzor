import { useEffect, useMemo, useState } from "react";
import { ListChecks } from "lucide-react";
import { Fab } from "@/components/ui/Fab";
import { SortToggle } from "@/components/ui/SortToggle";
import { cn } from "@/lib/cn";
import { groupByMonth, monthLabel, type SortDir } from "@/lib/utils";
import { repo } from "@/data/repository";
import type { Contact, OpenTopic, OpenTopicStatus } from "@/types";
import { TopicForm } from "./TopicForm";
import { TopicCard } from "./TopicCard";
import { STATUS_META, STATUS_ORDER } from "./status";

type Filter = "all" | OpenTopicStatus;

export function TopicsTab({ projectId }: { projectId: string }) {
  const [topics, setTopics] = useState<OpenTopic[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [dir, setDir] = useState<SortDir>("desc");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OpenTopic | undefined>();

  async function reload() {
    const [t, c] = await Promise.all([
      repo.listTopics(projectId),
      repo.listContacts(projectId),
    ]);
    setTopics(t);
    setContacts(c);
    setLoading(false);
  }

  useEffect(() => {
    reload();
  }, [projectId]);

  const contactById = useMemo(
    () => new Map(contacts.map((c) => [c.id, c])),
    [contacts]
  );

  const counts = useMemo(() => {
    const c: Record<Filter, number> = {
      all: topics.length,
      open: 0,
      in_progress: 0,
      closed: 0,
    };
    for (const t of topics) c[t.status]++;
    return c;
  }, [topics]);

  const filtered = useMemo(
    () =>
      filter === "all" ? topics : topics.filter((t) => t.status === filter),
    [topics, filter]
  );

  const groups = useMemo(
    () => groupByMonth(filtered, (t) => t.createdAt, dir),
    [filtered, dir]
  );

  function openAdd() {
    setEditing(undefined);
    setFormOpen(true);
  }
  function openEdit(t: OpenTopic) {
    setEditing(t);
    setFormOpen(true);
  }
  async function changeStatus(t: OpenTopic, status: OpenTopicStatus) {
    await repo.setTopicStatus(t.id, status);
    reload();
  }
  async function remove(t: OpenTopic) {
    if (!confirm(`Usunąć temat „${t.title}"?`)) return;
    await repo.deleteTopic(t.id);
    reload();
  }

  return (
    <div className="pb-24">
      {topics.length > 0 && (
        <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip active={filter === "all"} onClick={() => setFilter("all")}>
            Wszystkie <span className="opacity-60">{counts.all}</span>
          </Chip>
          {STATUS_ORDER.map((s) => (
            <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>
              <span className={cn("h-2 w-2 rounded-full", STATUS_META[s].dot)} />
              {STATUS_META[s].label}{" "}
              <span className="opacity-60">{counts[s]}</span>
            </Chip>
          ))}
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-center text-muted">Wczytywanie…</p>
      ) : topics.length === 0 ? (
        <EmptyState onAdd={openAdd} />
      ) : filtered.length === 0 ? (
        <p className="mt-8 text-center text-faint">
          Brak tematów dla wybranego statusu.
        </p>
      ) : (
        <>
          <div className="mb-3 flex justify-end">
            <SortToggle dir={dir} onChange={setDir} />
          </div>
          <div className="space-y-6">
            {groups.map(([key, items]) => (
              <section key={key}>
                <h2 className="mb-2 px-1 text-sm font-semibold text-muted">
                  {monthLabel(key)}
                </h2>
                <div className="space-y-3">
                  {items.map((t) => (
                    <TopicCard
                      key={t.id}
                      topic={t}
                      contact={
                        t.responsibleContactId
                          ? contactById.get(t.responsibleContactId)
                          : undefined
                      }
                      onStatusChange={(s) => changeStatus(t, s)}
                      onEdit={() => openEdit(t)}
                      onDelete={() => remove(t)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <Fab onClick={openAdd} label="Nowy temat" />

      <TopicForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        projectId={projectId}
        contacts={contacts}
        initial={editing}
        onSaved={reload}
      />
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
        "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition",
        active
          ? "bg-brand-600 text-brand-ink"
          : "border border-line bg-surface text-muted hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="mt-16 text-center">
      <ListChecks size={40} className="mx-auto text-faint" />
      <p className="mt-3 text-muted">Brak tematów otwartych.</p>
      <button
        onClick={onAdd}
        className="mt-2 font-medium text-brand-600 underline"
      >
        Dodaj pierwszy temat
      </button>
    </div>
  );
}
