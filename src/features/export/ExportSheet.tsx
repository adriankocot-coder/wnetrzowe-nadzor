import { useEffect, useState } from "react";
import { Check, FileDown, Clock } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Input, Field } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { dateInRange } from "@/lib/utils";
import { repo, acceptanceSummary } from "@/data/repository";
import {
  exportProjectPdf,
  type SectionKey,
  type SectionRange,
} from "@/lib/pdf";
import type { Project } from "@/types";

// Sekcje z zakresem dat — pozwalają nie powielać pozycji w kolejnych
// raportach (np. eksport tylko decyzji z ostatniego miesiąca).
type RangedKey = Exclude<SectionKey, "acceptance">;

const SECTIONS: { key: SectionKey; label: string; ranged: boolean }[] = [
  { key: "decisions", label: "Decyzje projektowe", ranged: true },
  { key: "reports", label: "Raporty wizyt", ranged: true },
  { key: "topics", label: "Tematy otwarte", ranged: true },
  { key: "acceptance", label: "Odbiory projektowe", ranged: false },
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ExportSheet({
  open,
  onClose,
  project,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
}) {
  const [sel, setSel] = useState<Record<SectionKey, boolean>>({
    reports: true,
    decisions: true,
    topics: true,
    acceptance: true,
  });
  // Domyślna data końcowa = dzień wykonywania eksportu.
  const [ranges, setRanges] = useState<Record<RangedKey, SectionRange>>({
    decisions: { from: "", to: todayIso() },
    reports: { from: "", to: todayIso() },
    topics: { from: "", to: todayIso() },
  });
  const [busy, setBusy] = useState(false);
  const [lastExport, setLastExport] = useState<string | null>(
    project.lastExportAt ?? null
  );

  // Świeży odczyt daty ostatniego eksportu przy każdym otwarciu — pomaga
  // dobrać datę „od" tak, by nie powielać pozycji z poprzedniego PDF.
  useEffect(() => {
    if (!open) return;
    repo
      .getProject(project.id)
      .then((p) => setLastExport(p?.lastExportAt ?? null));
    setRanges((r) => ({
      decisions: { ...r.decisions, to: r.decisions.to || todayIso() },
      reports: { ...r.reports, to: r.reports.to || todayIso() },
      topics: { ...r.topics, to: r.topics.to || todayIso() },
    }));
  }, [open, project.id]);

  const anySection = Object.values(sel).some(Boolean);

  function setRange(key: RangedKey, patch: Partial<SectionRange>) {
    setRanges((r) => ({ ...r, [key]: { ...r[key], ...patch } }));
  }

  async function run() {
    if (!anySection || busy) return;
    setBusy(true);
    try {
      const [reports, decisions, topics, rooms, contacts, summary] =
        await Promise.all([
          repo.listReports(project.id),
          repo.listDecisions(project.id),
          repo.listTopics(project.id),
          repo.listRooms(project.id),
          repo.listContacts(project.id),
          acceptanceSummary(project.id),
        ]);

      const roomById = new Map(rooms.map((r) => [r.id, r.name]));
      const contactById = new Map(contacts.map((c) => [c.id, c.person]));

      // Filtr wg daty właściwej pozycji (decyzja — jej data, raport i temat —
      // data utworzenia), żeby zakres był przewidywalny i pozycje nie
      // powielały się między eksportami. Celowo NIE wg terminu (dueDate):
      // raport z przyszłym terminem musi wejść do eksportu z dnia dodania.
      const fDecisions = sel.decisions
        ? decisions.filter((d) =>
            dateInRange(d.date, ranges.decisions.from, ranges.decisions.to)
          )
        : [];
      const fReports = sel.reports
        ? reports.filter((r) =>
            dateInRange(r.createdAt, ranges.reports.from, ranges.reports.to)
          )
        : [];
      const fTopics = sel.topics
        ? topics.filter((t) =>
            dateInRange(t.createdAt, ranges.topics.from, ranges.topics.to)
          )
        : [];

      let acceptance: {
        roomName: string;
        acceptedAt: string | null;
        items: Awaited<ReturnType<typeof repo.listAcceptanceItems>>;
      }[] = [];
      if (sel.acceptance) {
        const entries = rooms
          .map((r) => ({ room: r, sum: summary[r.id] }))
          .filter((e) => e.sum); // tylko rozpoczęte odbiory
        acceptance = await Promise.all(
          entries.map(async (e) => ({
            roomName: e.room.name,
            acceptedAt: e.sum!.acceptedAt,
            items: await repo.listAcceptanceItems(e.sum!.acceptanceRoomId!),
          }))
        );
      }

      exportProjectPdf({
        project,
        sections: sel,
        ranges: {
          decisions: sel.decisions ? ranges.decisions : undefined,
          reports: sel.reports ? ranges.reports : undefined,
          topics: sel.topics ? ranges.topics : undefined,
        },
        reports: fReports,
        decisions: fDecisions,
        topics: fTopics,
        acceptance,
        roomById,
        contactById,
      });
      await repo.markProjectExported(project.id);
      setLastExport(new Date().toISOString());
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Eksport do PDF">
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-[13px] font-medium text-muted">Sekcje</p>
          <div className="space-y-2">
            {SECTIONS.map((s) => {
              const on = sel[s.key];
              return (
                <div
                  key={s.key}
                  className={cn(
                    "rounded-xl transition",
                    on ? "bg-brand-500/10" : "bg-inset"
                  )}
                >
                  <button
                    onClick={() =>
                      setSel((p) => ({ ...p, [s.key]: !p[s.key] }))
                    }
                    className={cn(
                      "flex w-full items-center gap-3 p-3 text-left",
                      on ? "text-ink" : "text-muted"
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-6 w-6 place-items-center rounded-md border transition",
                        on
                          ? "border-brand-600 bg-brand-600 text-brand-ink"
                          : "border-line"
                      )}
                    >
                      {on && <Check size={16} />}
                    </span>
                    <span className="font-medium">{s.label}</span>
                  </button>

                  {s.ranged && on && (
                    <div className="grid grid-cols-2 gap-3 px-3 pb-3">
                      <Field label="Od">
                        <Input
                          type="date"
                          value={ranges[s.key as RangedKey].from}
                          onChange={(e) =>
                            setRange(s.key as RangedKey, {
                              from: e.target.value,
                            })
                          }
                        />
                      </Field>
                      <Field label="Do">
                        <Input
                          type="date"
                          value={ranges[s.key as RangedKey].to}
                          onChange={(e) =>
                            setRange(s.key as RangedKey, {
                              to: e.target.value,
                            })
                          }
                        />
                      </Field>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-faint">
            Puste pole „Od" = od początku projektu. Zakres liczony wg daty
            pozycji (decyzja — jej data, raport i temat — data utworzenia).
            Odbiory eksportowane są w całości.
          </p>
        </div>

        {lastExport && (
          <p className="flex items-center gap-1.5 text-xs text-faint">
            <Clock size={13} /> Ostatni eksport PDF:{" "}
            {new Date(lastExport).toLocaleString("pl-PL")}
          </p>
        )}

        <Button
          size="lg"
          className="w-full"
          disabled={!anySection || busy}
          onClick={run}
        >
          <FileDown size={18} /> Generuj PDF
        </Button>
      </div>
    </Sheet>
  );
}
