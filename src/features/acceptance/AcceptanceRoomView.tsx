import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  Copy,
  Trash2,
  Pencil,
  Check,
  Plus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { repo } from "@/data/repository";
import type { AcceptanceItem, Room } from "@/types";
import { AcceptanceItemRow } from "./AcceptanceItemRow";
import { CopyAcceptanceSheet } from "./CopyAcceptanceSheet";
import { ACC_STATUS_META } from "./status";
import { HalfCircle } from "./icons";

export function AcceptanceRoomView({
  room,
  acceptanceRoomId,
  initialAcceptedAt,
  rooms,
  onBack,
  onChanged,
}: {
  room: Room;
  acceptanceRoomId: string;
  initialAcceptedAt: string | null;
  rooms: Room[];
  onBack: () => void;
  onChanged: () => void;
}) {
  const [items, setItems] = useState<AcceptanceItem[]>([]);
  const [acceptedAt, setAcceptedAt] = useState<string | null>(initialAcceptedAt);
  const [copyOpen, setCopyOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newLabel, setNewLabel] = useState("");

  async function load() {
    setItems(await repo.listAcceptanceItems(acceptanceRoomId));
  }
  useEffect(() => {
    load();
  }, [acceptanceRoomId]);

  function changeItem(
    id: string,
    patch: Partial<Pick<AcceptanceItem, "status" | "notes" | "acceptedDate">>
  ) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    repo.updateAcceptanceItem(id, patch).then(onChanged);
  }

  async function addItem() {
    const label = newLabel.trim();
    if (!label) return;
    await repo.addAcceptanceItem(acceptanceRoomId, label);
    setNewLabel("");
    await load();
    onChanged();
  }

  async function deleteItem(id: string) {
    await repo.deleteAcceptanceItem(id);
    await load();
    onChanged();
  }

  function changeDate(date: string | null) {
    setAcceptedAt(date);
    repo.setAcceptanceDate(acceptanceRoomId, date).then(onChanged);
  }

  const stats = useMemo(() => {
    const ok = items.filter((i) => i.status === "ok").length;
    const partial = items.filter((i) => i.status === "partial").length;
    const no = items.filter((i) => i.status === "no").length;
    return { ok, partial, no, total: items.length, done: ok + partial + no };
  }, [items]);

  return (
    <div className="pb-24">
      <button
        onClick={onBack}
        className="mb-3 -ml-1 flex items-center gap-1 text-sm font-medium text-brand-600"
      >
        <ChevronLeft size={18} /> Wszystkie pomieszczenia
      </button>

      <div className="rounded-3xl bg-surface p-5 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-ink">
              {room.name}
            </h2>
            <p className="text-sm text-muted">
              Ocenione {stats.done} / {stats.total}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant={editing ? "primary" : "secondary"}
              size="sm"
              onClick={() => setEditing((v) => !v)}
            >
              <Pencil size={15} /> {editing ? "Gotowe" : "Edytuj"}
            </Button>
            {!editing && (
              <Button variant="secondary" size="sm" onClick={() => setCopyOpen(true)}>
                <Copy size={15} /> Kopiuj
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-inset">
          <Seg n={stats.ok} total={stats.total} cls={ACC_STATUS_META.ok.bar} />
          <Seg n={stats.partial} total={stats.total} cls={ACC_STATUS_META.partial.bar} />
          <Seg n={stats.no} total={stats.total} cls={ACC_STATUS_META.no.bar} />
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-muted">
          <span className="shrink-0 font-medium">Data odbioru pomieszczenia:</span>
          <Input
            type="date"
            value={acceptedAt ?? ""}
            onChange={(e) => changeDate(e.target.value || null)}
            className="h-10 max-w-[12rem]"
          />
        </label>
      </div>

      {/* Legenda statusów */}
      {!editing && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-muted">
          <Legend icon={<Check size={13} strokeWidth={2.5} />} cls={ACC_STATUS_META.ok.color} label="Zgodne" />
          <Legend icon={<HalfCircle size={12} />} cls={ACC_STATUS_META.partial.color} label="Częściowo" />
          <Legend icon={<X size={13} strokeWidth={2.5} />} cls={ACC_STATUS_META.no.color} label="Nie" />
          <span className="text-faint">· dotknij, by ustawić</span>
        </div>
      )}

      <div className="mt-3 rounded-3xl bg-surface px-4 shadow-card">
        {items.map((item) => (
          <AcceptanceItemRow
            key={item.id}
            item={item}
            editing={editing}
            onChange={(patch) => changeItem(item.id, patch)}
            onDelete={() => deleteItem(item.id)}
          />
        ))}

        {editing && (
          <div className="flex gap-2 py-3">
            <Input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addItem()}
              placeholder="Nowa pozycja checklisty…"
              className="flex-1"
            />
            <Button onClick={addItem} className="px-3" aria-label="Dodaj pozycję">
              <Plus size={20} />
            </Button>
          </div>
        )}
      </div>

      {!editing && (
        <button
          onClick={async () => {
            if (confirm(`Usunąć odbiór pomieszczenia „${room.name}"?`)) {
              await repo.deleteAcceptance(acceptanceRoomId);
              onChanged();
              onBack();
            }
          }}
          className="mt-4 flex items-center gap-1.5 text-sm font-medium text-red-600"
        >
          <Trash2 size={15} /> Usuń odbiór tego pomieszczenia
        </button>
      )}

      <CopyAcceptanceSheet
        open={copyOpen}
        onClose={() => setCopyOpen(false)}
        sourceAcceptanceRoomId={acceptanceRoomId}
        sourceRoomId={room.id}
        rooms={rooms}
        onCopied={onChanged}
      />
    </div>
  );
}

function Seg({ n, total, cls }: { n: number; total: number; cls: string }) {
  if (n === 0 || total === 0) return null;
  return <div className={cls} style={{ width: `${(n / total) * 100}%` }} />;
}

function Legend({
  icon,
  cls,
  label,
}: {
  icon: React.ReactNode;
  cls: string;
  label: string;
}) {
  return (
    <span className={`flex items-center gap-1 ${cls}`}>
      {icon} {label}
    </span>
  );
}
