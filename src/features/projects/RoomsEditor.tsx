import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, Check, X, DoorOpen } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { repo } from "@/data/repository";
import type { Room } from "@/types";

function parseArea(value: string): number | null {
  const n = value.trim() ? Number(value.replace(",", ".")) : null;
  return n !== null && !Number.isNaN(n) ? n : null;
}

export function RoomsEditor({
  projectId,
  onChanged,
}: {
  projectId: string;
  onChanged: () => void;
}) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [name, setName] = useState("");
  const [area, setArea] = useState("");

  // Inline edycja istniejącego pomieszczenia (pkt 1).
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editArea, setEditArea] = useState("");

  async function reload() {
    setRooms(await repo.listRooms(projectId));
  }
  useEffect(() => {
    reload();
  }, [projectId]);

  async function add() {
    if (!name.trim()) return;
    await repo.addRoom(projectId, { name, areaM2: parseArea(area) });
    setName("");
    setArea("");
    await reload();
    onChanged();
  }

  function startEdit(r: Room) {
    setEditId(r.id);
    setEditName(r.name);
    setEditArea(r.areaM2 != null ? String(r.areaM2) : "");
  }
  function cancelEdit() {
    setEditId(null);
  }
  async function saveEdit() {
    if (!editId || !editName.trim()) return;
    await repo.updateRoom(editId, {
      name: editName.trim(),
      areaM2: parseArea(editArea),
    });
    setEditId(null);
    await reload();
    onChanged();
  }

  async function remove(id: string) {
    if (!confirm("Usunąć pomieszczenie?")) return;
    if (editId === id) setEditId(null);
    await repo.deleteRoom(id);
    await reload();
    onChanged();
  }

  const totalArea = rooms.reduce((s, r) => s + (r.areaM2 ?? 0), 0);

  return (
    <section className="rounded-2xl bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold text-ink">
          <DoorOpen size={18} className="text-brand-600" /> Pomieszczenia
        </h2>
        {totalArea > 0 && (
          <span className="text-sm text-muted">
            razem {totalArea.toFixed(1)} m²
          </span>
        )}
      </div>

      <ul className="mt-3 divide-y divide-line">
        {rooms.map((r) =>
          editId === r.id ? (
            <li key={r.id} className="flex items-center gap-2 py-2.5">
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveEdit();
                  if (e.key === "Escape") cancelEdit();
                }}
                placeholder="Nazwa pomieszczenia"
                className="h-10 flex-1"
                autoFocus
              />
              <Input
                value={editArea}
                onChange={(e) => setEditArea(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveEdit();
                  if (e.key === "Escape") cancelEdit();
                }}
                inputMode="decimal"
                placeholder="m²"
                className="h-10 w-20"
              />
              <button
                onClick={saveEdit}
                disabled={!editName.trim()}
                aria-label="Zapisz"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-emerald-600 hover:bg-emerald-500/10 disabled:opacity-40"
              >
                <Check size={18} />
              </button>
              <button
                onClick={cancelEdit}
                aria-label="Anuluj"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-inset hover:text-ink"
              >
                <X size={18} />
              </button>
            </li>
          ) : (
            <li key={r.id} className="flex items-center gap-2 py-2.5">
              <span className="flex-1 text-ink">{r.name}</span>
              <span className="text-sm text-muted">
                {r.areaM2 != null ? `${r.areaM2} m²` : "—"}
              </span>
              <button
                onClick={() => startEdit(r)}
                aria-label="Edytuj pomieszczenie"
                className="grid h-8 w-8 place-items-center rounded-lg text-faint hover:bg-inset hover:text-ink"
              >
                <Pencil size={15} />
              </button>
              <button
                onClick={() => remove(r.id)}
                aria-label="Usuń pomieszczenie"
                className="grid h-8 w-8 place-items-center rounded-lg text-faint hover:bg-red-500/10 hover:text-red-600"
              >
                <Trash2 size={16} />
              </button>
            </li>
          )
        )}
        {rooms.length === 0 && (
          <li className="py-3 text-sm text-faint">
            Brak pomieszczeń — dodaj pierwsze poniżej.
          </li>
        )}
      </ul>

      <div className="mt-3 flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Nazwa pomieszczenia"
          className="flex-1"
        />
        <Input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          inputMode="decimal"
          placeholder="m²"
          className="w-24"
        />
        <Button onClick={add} aria-label="Dodaj pomieszczenie" className="px-3">
          <Plus size={20} />
        </Button>
      </div>
    </section>
  );
}
