import { useEffect, useMemo, useState } from "react";
import { Gavel } from "lucide-react";
import { Fab } from "@/components/ui/Fab";
import { cn } from "@/lib/cn";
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

  const filtered = useMemo(() => {
    if (roomFilter === "all") return decisions;
    if (roomFilter === "none") return decisions.filter((d) => !d.roomId);
    return decisions.filter((d) => d.roomId === roomFilter);
  }, [decisions, roomFilter]);

  const usedRoomIds = useMemo(
    () => new Set(decisions.map((d) => d.roomId).filter(Boolean) as string[]),
    [decisions]
  );
  const hasUnassigned = decisions.some((d) => !d.roomId);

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
      {decisions.length > 0 && (
        <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip active={roomFilter === "all"} onClick={() => setRoomFilter("all")}>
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
      )}

      {loading ? (
        <p className="mt-8 text-center text-muted">Wczytywanie…</p>
      ) : decisions.length === 0 ? (
        <EmptyState onAdd={openAdd} />
      ) : filtered.length === 0 ? (
        <p className="mt-8 text-center text-faint">
          Brak decyzji dla wybranego pomieszczenia.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((d) => (
            <DecisionCard
              key={d.id}
              decision={d}
              roomName={d.roomId ? roomById.get(d.roomId)?.name : undefined}
              approver={
                d.approvedByContactId
                  ? contactById.get(d.approvedByContactId)
                  : undefined
              }
              onEdit={() => openEdit(d)}
              onDelete={() => remove(d)}
            />
          ))}
        </div>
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
