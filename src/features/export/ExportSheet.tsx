import { useEffect, useState } from "react";
import { Check, FileDown, Clock } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Input, Field } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import { repo, acceptanceSummary } from "@/data/repository";
import { exportProjectPdf, type SectionKey } from "@/lib/pdf";
import type { Project } from "@/types";

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "reports", label: "Raporty wizyt" },
  { key: "decisions", label: "Decyzje projektowe" },
  { key: "topics", label: "Tematy otwarte" },
  { key: "acceptance", label: "Odbiory projektowe" },
];

function inRange(value: string | null, from: string, to: string): boolean {
  if (!value) return !from && !to; // bez daty → tylko gdy brak filtra
  const d = value.slice(0, 10);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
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
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sel, setSel] = useState<Record<SectionKey, boolean>>({
    reports: true,
    decisions: true,
    topics: true,
    acceptance: true,
  });
  const [busy, setBusy] = useState(false);
  const [lastExport, setLastExport] = useState<string | null>(
    project.lastExportAt ?? null
  );

  // Świeży odczyt daty ostatniego eksportu przy każdym otwarciu (pkt 6).
  useEffect(() => {
    if (!open) return;
    repo
      .getProject(project.id)
      .then((p) => setLastExport(p?.lastExportAt ?? null));
  }, [open, project.id]);

  const anySection = Object.values(sel).some(Boolean);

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

      // Filtr wg DATY EDYCJI (updatedAt) — uwzględnia pozycje zmienione w zakresie.
      const fReports = sel.reports
        ? reports.filter((r) => inRange(r.updatedAt ?? r.createdAt, from, to))
        : [];
      const fDecisions = sel.decisions
        ? decisions.filter((d) => inRange(d.updatedAt ?? d.date, from, to))
        : [];
      const fTopics = sel.topics
        ? topics.filter((t) => inRange(t.updatedAt ?? t.createdAt, from, to))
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
        const withDate = entries.filter((e) =>
          from || to
            ? inRange(e.sum!.updatedAt ?? e.sum!.acceptedAt, from, to)
            : true
        );
        acceptance = await Promise.all(
          withDate.map(async (e) => ({
            roomName: e.room.name,
            acceptedAt: e.sum!.acceptedAt,
            items: await repo.listAcceptanceItems(e.sum!.acceptanceRoomId!),
          }))
        );
      }

      exportProjectPdf({
        project,
        dateFrom: from || null,
        dateTo: to || null,
        lastExportAt: lastExport, // poprzedni eksport (przed tym)
        sections: sel,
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
          <p className="mb-2 text-[13px] font-medium text-muted">
            Zakres dat (opcjonalnie)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Od">
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </Field>
            <Field label="Do">
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </Field>
          </div>
          <p className="mt-1 text-xs text-faint">
            Puste pola = cały okres. Uwzględniane są pozycje edytowane
            w podanym zakresie (dotyczy też Odbiorów).
          </p>
        </div>

        <div>
          <p className="mb-2 text-[13px] font-medium text-muted">Sekcje</p>
          <div className="space-y-2">
            {SECTIONS.map((s) => {
              const on = sel[s.key];
              return (
                <button
                  key={s.key}
                  onClick={() => setSel((p) => ({ ...p, [s.key]: !p[s.key] }))}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl p-3 text-left transition",
                    on ? "bg-brand-500/10 text-ink" : "bg-inset text-muted"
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
              );
            })}
          </div>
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
