import { useEffect, useState } from "react";
import { Plus, Trash2, DoorOpen } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { repo } from "@/data/repository";
import type { Room } from "@/types";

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

  async function reload() {
    setRooms(await repo.listRooms(projectId));
  }
  useEffect(() => {
    reload();
  }, [projectId]);

  async function add() {
    if (!name.trim()) return;
    const areaNum = area.trim() ? Number(area.replace(",", ".")) : null;
    await repo.addRoom(projectId, {
      name,
      areaM2: areaNum !== null && !Number.isNaN(areaNum) ? areaNum : null,
    });
    setName("");
    setArea("");
    await reload();
    onChanged();
  }

  async function remove(id: string) {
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
        {rooms.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-2.5">
            <span className="flex-1 text-ink">{r.name}</span>
            <span className="text-sm text-muted">
              {r.areaM2 != null ? `${r.areaM2} m²` : "—"}
            </span>
            <button
              onClick={() => remove(r.id)}
              aria-label="Usuń pomieszczenie"
              className="grid h-8 w-8 place-items-center rounded-lg text-faint hover:bg-red-500/10 hover:text-red-600"
            >
              <Trash2 size={16} />
            </button>
          </li>
        ))}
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
