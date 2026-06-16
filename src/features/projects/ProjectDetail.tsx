import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Pencil,
  Archive,
  ArchiveRestore,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";
import { repo } from "@/data/repository";
import type { Project } from "@/types";
import { ProjectForm } from "./ProjectForm";
import { ProjectOverview } from "./ProjectOverview";
import { ReportsTab } from "@/features/reports/ReportsTab";
import { DecisionsTab } from "@/features/decisions/DecisionsTab";
import { TopicsTab } from "@/features/topics/TopicsTab";
import { AcceptanceTab } from "@/features/acceptance/AcceptanceTab";
import { cn } from "@/lib/cn";

const TABS = [
  { key: "dane", label: "Dane" },
  { key: "raporty", label: "Raporty" },
  { key: "decyzje", label: "Decyzje" },
  { key: "tematy", label: "Tematy" },
  { key: "odbiory", label: "Odbiory" },
] as const;

export function ProjectDetail() {
  const { projectId, tab } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const activeTab = tab ?? "dane";

  async function reload() {
    if (!projectId) return;
    setProject((await repo.getProject(projectId)) ?? null);
  }

  useEffect(() => {
    reload();
  }, [projectId]);

  // Auto-ukrywanie komunikatu (toast) po archiwizacji / przywróceniu.
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

  if (project === undefined) {
    return <p className="p-8 text-center text-faint">Wczytywanie…</p>;
  }
  if (project === null) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted">Nie znaleziono projektu.</p>
        <button
          onClick={() => navigate("/projekty")}
          className="mt-3 font-medium text-brand-600 underline"
        >
          Wróć do listy
        </button>
      </div>
    );
  }

  const isActive = project.status === "active";

  async function toggleArchive() {
    await repo.setProjectStatus(project!.id, isActive ? "archived" : "active");
    setToast(isActive ? "Projekt zarchiwizowany" : "Projekt przywrócony");
    reload();
  }

  async function deletePermanently() {
    if (
      !confirm(
        `Trwale usunąć projekt „${project!.name}"?\n\n` +
          "Usunięte zostaną też wszystkie pomieszczenia, kontakty, raporty, " +
          "decyzje, tematy i odbiory. Tej operacji nie można cofnąć."
      )
    )
      return;
    await repo.deleteProject(project!.id);
    navigate("/projekty");
  }

  return (
    <div className="min-h-full pb-28">
      <AppHeader
        title={project.name}
        subtitle={project.location}
        back="/projekty"
        right={
          <button
            onClick={() => setEditing(true)}
            aria-label="Edytuj projekt"
            className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-inset hover:text-ink"
          >
            <Pencil size={19} />
          </button>
        }
      />

      {/* Sticky taby */}
      <nav className="sticky top-[60px] z-20 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-3">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => navigate(`/projekt/${project.id}/${t.key}`)}
              className={cn(
                "shrink-0 border-b-2 px-3.5 py-3 text-sm font-medium transition",
                activeTab === t.key
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-muted hover:text-ink"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-3xl px-4 py-4">
        {activeTab === "dane" ? (
          <ProjectOverview project={project} onChanged={reload} />
        ) : activeTab === "raporty" ? (
          <ReportsTab projectId={project.id} />
        ) : activeTab === "decyzje" ? (
          <DecisionsTab projectId={project.id} />
        ) : activeTab === "tematy" ? (
          <TopicsTab projectId={project.id} />
        ) : activeTab === "odbiory" ? (
          <AcceptanceTab projectId={project.id} />
        ) : (
          <ModulePlaceholder label={labelFor(activeTab)} />
        )}
      </main>

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-medium text-brand-ink shadow-pop">
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}

      {activeTab === "dane" && (
        <div className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 gap-2">
          <Button
            variant={isActive ? "secondary" : "primary"}
            size="lg"
            onClick={toggleArchive}
            className="shadow-card"
          >
            {isActive ? (
              <>
                <Archive size={18} /> Archiwizuj
              </>
            ) : (
              <>
                <ArchiveRestore size={18} /> Przywróć
              </>
            )}
          </Button>
          {!isActive && (
            <Button
              variant="danger"
              size="lg"
              onClick={deletePermanently}
              className="shadow-card"
            >
              <Trash2 size={18} /> Usuń trwale
            </Button>
          )}
        </div>
      )}

      <ProjectForm
        open={editing}
        onClose={() => setEditing(false)}
        onSaved={reload}
        initial={{
          id: project.id,
          name: project.name,
          location: project.location,
        }}
      />
    </div>
  );
}

function labelFor(tab: string) {
  return TABS.find((t) => t.key === tab)?.label ?? tab;
}

function ModulePlaceholder({ label }: { label: string }) {
  return (
    <div className="mt-16 rounded-2xl border border-dashed border-line bg-surface/60 p-8 text-center">
      <p className="font-medium text-ink">Moduł „{label}"</p>
      <p className="mt-1 text-sm text-muted">
        Zaplanowany w kolejnej iteracji. Dane podstawowe, pomieszczenia
        i kontakty są już dostępne w zakładce „Dane".
      </p>
    </div>
  );
}
