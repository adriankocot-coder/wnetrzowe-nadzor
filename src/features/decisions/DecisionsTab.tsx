import { useEffect, useMemo, useState } from "react";
import { Gavel } from "lucide-react";
import { Fab } from "@/components/ui/Fab";
import { SortToggle } from "@/components/ui/SortToggle";
import { DateRangeFilter } from "@/components/ui/DateRangeFilter";
import { cn } from "@/lib/cn";
import { dateInRange, groupByMonth, monthLabel, type SortDir } from "@/lib/utils";
import { repo } from "@/data/repository";
import type { Contact, DesignDecision, Room } from "@/types";
import { DecisionForm } from "./DecisionForm";
import { DecisionCard } from "./DecisionCard";

export function DecisionsTab({ projectId }: { projectId: string }) {
  const [decisions, setDecisions] = useState<DesignDecision[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomFilter, setRoomFilter] = useState<string>("all");
  const [dir, setDir] = useState<SortDir>("desc");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DesignDecision | undefined>();

  async function reload() {
    const [d, rm, c] = await Promise.all([
      repo.listDecisions(projectId),
      repo.listRooms(projectId),
      repo.listContacts(projectId),
    ]);
    setDecisions(d);
    setRooms(rm);
    setContacts(c);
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

  const filtered = useMemo(
    () =>
      decisions.filter((d) => {
        const roomOk =
          roomFilter === "all"
            ? true
            : roomFilter === "none"
            ? d.roomIds.length === 0
            : d.roomIds.includes(roomFilter);
        return roomOk && dateInRange(d.date, from, to);
      }),
    [decisions, roomFilter, from, to]
  );

  const groups = useMemo(
    () => groupByMonth(filtered, (d) => d.createdAt, dir),
    [filtered, dir]
  );

  const usedRoomIds = useMemo(
    () => new Set(decisions.flatMap((d) => d.roomIds)),
    [decisions]
  );
  const hasUnassigned = decisions.some((d) => d.roomIds.length === 0);

  function openAdd() {
    setEditing(undefined);
    setFormOpen(true);
  }
  function openEdit(d: DesignDecision) {
    setEditing(d);
    setFormOpen(true);
  }
  async function remove(d: DesignDecision) {
    if (!confirm(`Usunąć decyzję nr ${d.number}?`)) return;
    await repo.deleteDecision(d.id);
    reload();
  }

  return (
    <div className="pb-24">
      {loading ? (
        <p className="mt-8 text-center text-muted">Wczytywanie…</p>
      ) : decisions.length === 0 ? (
        <EmptyState onAdd={openAdd} />
      ) : (
        <>
          {/* Pasek sterowania — sortowanie + filtr dat (jak w Raportach) */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">
              {filtered.length}{" "}
              {filtered.length === 1 ? "decyzja" : "decyzji"}
            </span>
            <SortToggle dir={dir} onChange={setDir} />
            <DateRangeFilter from={from} to={to} onFrom={setFrom} onTo={setTo} />
          </div>

          {/* Filtr po pomieszczeniach */}
          <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
            <Chip
              active={roomFilter === "all"}
              onClick={() => setRoomFilter("all")}
            >
              Wszystkie
            </Chip>
            {rooms
              .filter((r) => usedRoomIds.has(r.id))
              .map((r) => (
                <Chip
                  key={r.id}
                  active={roomFilter === r.id}
                  onClick={() => setRoomFilter(r.id)}
                >
                  {r.name}
                </Chip>
              ))}
            {hasUnassigned && (
              <Chip
                active={roomFilter === "none"}
                onClick={() => setRoomFilter("none")}
              >
                Bez pomieszczenia
              </Chip>
            )}
          </div>

          {filtered.length === 0 ? (
            <p className="mt-8 text-center text-faint">
              Brak decyzji dla wybranych filtrów.
            </p>
          ) : (
            <div className="space-y-6">
              {groups.map(([key, items]) => (
                <section key={key}>
                  <h2 className="mb-2 px-1 text-sm font-semibold text-muted">
                    {monthLabel(key)}
                  </h2>
                  <div className="space-y-3">
                    {items.map((d) => (
                      <DecisionCard
                        key={d.id}
                        decision={d}
                        roomNames={d.roomIds
                          .map((id) => roomById.get(id)?.name)
                          .filter((n): n is string => !!n)}
                        approvers={d.approvedByContactIds
                          .map((id) => contactById.get(id))
                          .filter((c): c is Contact => !!c)}
                        onEdit={() => openEdit(d)}
                        onDelete={() => remove(d)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <Fab onClick={openAdd} label="Nowa decyzja" />

      <DecisionForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        projectId={projectId}
        rooms={rooms}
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
        "shrink-0 rounded-full px-3.5 py-2 text-sm font-medium transition",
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
      <Gavel size={40} className="mx-auto text-faint" />
      <p className="mt-3 text-muted">Brak decyzji projektowych.</p>
      <button
        onClick={onAdd}
        className="mt-2 font-medium text-brand-600 underline"
      >
        Dodaj pierwszą decyzję
      </button>
    </div>
  );
}
