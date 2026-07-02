import { useEffect, useState } from "react";
import { Footprints, Plus, X } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Input, Field } from "@/components/ui/Input";
import { repo } from "@/data/repository";
import { formatDate } from "@/lib/utils";
import type { Visit } from "@/types";

// Wizyty na budowie — prosty rejestr dat „byliśmy tego dnia".
// Wyświetlany nad listą raportów; dodawanie przez dolny arkusz z datą.
export function VisitsSection({ projectId }: { projectId: string }) {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);

  async function reload() {
    setVisits(await repo.listVisits(projectId));
  }

  useEffect(() => {
    reload();
  }, [projectId]);

  function openAdd() {
    setDate(new Date().toISOString().slice(0, 10)); // domyślnie dziś
    setSheetOpen(true);
  }

  async function add() {
    if (!date || busy) return;
    setBusy(true);
    try {
      await repo.addVisit(projectId, date);
      await reload();
      setSheetOpen(false);
    } finally {
      setBusy(false);
    }
  }

  async function remove(v: Visit) {
    if (!confirm(`Usunąć wizytę z dnia ${formatDate(v.date)}?`)) return;
    await repo.deleteVisit(v.id);
    reload();
  }

  return (
    <section className="mb-4 rounded-2xl bg-surface p-4 shadow-card">
      <div className="flex items-center gap-2">
        <Footprints size={16} className="text-brand-600" />
        <h2 className="flex-1 text-sm font-semibold text-ink">
          Wizyty na budowie
          {visits.length > 0 && (
            <span className="ml-1.5 font-normal text-faint">
              {visits.length}
            </span>
          )}
        </h2>
        <button
          onClick={openAdd}
          className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-500/10"
        >
          <Plus size={15} /> Dodaj
        </button>
      </div>

      {visits.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {visits.map((v) => (
            <span
              key={v.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-inset px-3 py-1.5 text-sm font-medium text-ink"
            >
              {formatDate(v.date)}
              <button
                onClick={() => remove(v)}
                aria-label={`Usuń wizytę ${formatDate(v.date)}`}
                className="grid h-4 w-4 place-items-center rounded-full text-faint hover:bg-red-500/15 hover:text-red-600"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-sm text-faint">
          Brak zapisanych wizyt. Dodaj datę pojawienia się na budowie.
        </p>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Nowa wizyta na budowie"
      >
        <div className="space-y-5">
          <Field label="Data wizyty">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Button
            size="lg"
            className="w-full"
            disabled={!date || busy}
            onClick={add}
          >
            <Plus size={18} /> Dodaj wizytę
          </Button>
        </div>
      </Sheet>
    </section>
  );
}
