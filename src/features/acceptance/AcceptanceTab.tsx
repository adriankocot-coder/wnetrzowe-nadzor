import { useEffect, useMemo, useState } from "react";
import { ClipboardCheck, ChevronRight, CalendarCheck } from "lucide-react";
import {
  repo,
  acceptanceSummary,
  type RoomAcceptanceSummary,
} from "@/data/repository";
import type { Room } from "@/types";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/cn";
import { AcceptanceRoomView } from "./AcceptanceRoomView";
import { ACC_STATUS_META } from "./status";

interface Selected {
  room: Room;
  acceptanceRoomId: string;
  acceptedAt: string | null;
}

export function AcceptanceTab({ projectId }: { projectId: string }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [summary, setSummary] = useState<Record<string, RoomAcceptanceSummary>>(
    {}
  );
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Selected | null>(null);

  async function reload() {
    const [rm, sum] = await Promise.all([
      repo.listRooms(projectId),
      acceptanceSummary(projectId),
    ]);
    setRooms(rm);
    setSummary(sum);
    setLoading(false);
  }

  useEffect(() => {
    reload();
  }, [projectId]);

  async function openRoom(room: Room) {
    const acc = await repo.startAcceptance(projectId, room.id);
    setSelected({ room, acceptanceRoomId: acc.id, acceptedAt: acc.acceptedAt });
  }

  const totals = useMemo(() => {
    const vals = Object.values(summary);
    return {
      startedRooms: vals.length,
      ok: vals.reduce((s, v) => s + v.ok, 0),
      partial: vals.reduce((s, v) => s + v.partial, 0),
      no: vals.reduce((s, v) => s + v.no, 0),
      total: vals.reduce((s, v) => s + v.total, 0),
    };
  }, [summary]);

  if (selected) {
    return (
      <AcceptanceRoomView
        room={selected.room}
        acceptanceRoomId={selected.acceptanceRoomId}
        initialAcceptedAt={selected.acceptedAt}
        rooms={rooms}
        onBack={() => {
          setSelected(null);
          reload();
        }}
        onChanged={reload}
      />
    );
  }

  if (loading) {
    return <p className="mt-8 text-center text-muted">Wczytywanie…</p>;
  }

  if (rooms.length === 0) {
    return (
      <div className="mt-16 text-center">
        <ClipboardCheck size={40} className="mx-auto text-faint" />
        <p className="mt-3 text-muted">
          Najpierw dodaj pomieszczenia w zakładce „Dane".
        </p>
      </div>
    );
  }

  return (
    <div className="pb-24">
      {totals.total > 0 && (
        <div className="mb-4 rounded-2xl bg-surface p-4 shadow-card">
          <p className="text-sm font-medium text-muted">
            Postęp odbiorów ({totals.startedRooms}/{rooms.length} pomieszczeń)
          </p>
          <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-inset">
            <Seg n={totals.ok} total={totals.total} cls={ACC_STATUS_META.ok.bar} />
            <Seg
              n={totals.partial}
              total={totals.total}
              cls={ACC_STATUS_META.partial.bar}
            />
            <Seg n={totals.no} total={totals.total} cls={ACC_STATUS_META.no.bar} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <Legend cls={ACC_STATUS_META.ok.dot} label={`Zgodne ${totals.ok}`} />
            <Legend
              cls={ACC_STATUS_META.partial.dot}
              label={`Częściowo ${totals.partial}`}
            />
            <Legend cls={ACC_STATUS_META.no.dot} label={`Nie ${totals.no}`} />
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {rooms.map((room) => {
          const s = summary[room.id];
          return (
            <button
              key={room.id}
              onClick={() => openRoom(room)}
              className="flex w-full items-center gap-3 rounded-2xl bg-surface p-4 text-left shadow-card transition hover:shadow-pop active:scale-[0.99]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-ink">{room.name}</h3>
                  {s?.acceptedAt && (
                    <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                      <CalendarCheck size={13} /> {formatDate(s.acceptedAt)}
                    </span>
                  )}
                </div>

                {s ? (
                  <>
                    <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-inset">
                      <Seg n={s.ok} total={s.total} cls={ACC_STATUS_META.ok.bar} />
                      <Seg
                        n={s.partial}
                        total={s.total}
                        cls={ACC_STATUS_META.partial.bar}
                      />
                      <Seg n={s.no} total={s.total} cls={ACC_STATUS_META.no.bar} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      Ocenione {s.ok + s.partial + s.no} / {s.total}
                      {s.pending > 0 && ` · ${s.pending} do oceny`}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-brand-600">
                    Rozpocznij odbiór →
                  </p>
                )}
              </div>
              <ChevronRight size={20} className="shrink-0 text-faint" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Seg({ n, total, cls }: { n: number; total: number; cls: string }) {
  if (n === 0 || total === 0) return null;
  return <div className={cls} style={{ width: `${(n / total) * 100}%` }} />;
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("h-2 w-2 rounded-full", cls)} />
      {label}
    </span>
  );
}
