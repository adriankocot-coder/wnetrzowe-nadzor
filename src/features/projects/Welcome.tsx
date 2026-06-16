import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, Search, Plus, ArrowRight } from "lucide-react";
import { useChrome } from "@/components/chrome";
import { Logo } from "@/components/Logo";
import { AnimalMascot } from "@/components/AnimalMascot";
import { Button } from "@/components/ui/Button";
import { repo, type ProjectSummary } from "@/data/repository";
import { seedIfEmpty } from "@/data/seed";
import { ProjectCard } from "./ProjectCard";
import { ProjectForm } from "./ProjectForm";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return "Dobranoc";
  if (h < 18) return "Dzień dobry";
  return "Dobry wieczór";
}

export function Welcome() {
  const navigate = useNavigate();
  const { openDrawer, openSearch } = useChrome();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  async function reload() {
    const all = await repo.listProjects();
    setProjects(all.filter((p) => p.status === "active"));
    setLoading(false);
  }
  useEffect(() => {
    seedIfEmpty().then(reload);
  }, []);

  const shown = projects.slice(0, 6);

  return (
    <div className="relative min-h-full overflow-hidden">
      {/* Delikatne tło */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-brand-500/15 blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-brand-500/10 to-transparent" />
      </div>

      {/* Minimalny pasek */}
      <header className="safe-top">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-3 py-3">
          <button
            onClick={openDrawer}
            aria-label="Menu"
            className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-inset hover:text-ink"
          >
            <Menu size={22} />
          </button>
          <button
            onClick={openSearch}
            aria-label="Szukaj"
            className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-inset hover:text-ink"
          >
            <Search size={20} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        <Logo withText={false} className="mb-5 [&>span]:h-14 [&>span]:w-14 [&_svg]:!h-7 [&_svg]:!w-7" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-ink">
              {greeting()}
            </h1>
            <p className="mt-1 text-[15px] text-muted">
              Wybierz projekt, aby kontynuować, albo dodaj nowy.
            </p>
          </div>
          <AnimalMascot className="h-20 w-20 shrink-0 sm:h-24 sm:w-24" />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button size="lg" onClick={() => setAdding(true)}>
            <Plus size={18} /> Nowy projekt
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate("/projekty")}
          >
            Wszystkie projekty <ArrowRight size={16} />
          </Button>
        </div>

        <div className="mt-8">
          {loading ? (
            <p className="text-muted">Wczytywanie…</p>
          ) : shown.length === 0 ? (
            <div className="rounded-2xl bg-surface p-8 text-center shadow-card">
              <p className="text-muted">Nie masz jeszcze aktywnych projektów.</p>
              <button
                onClick={() => setAdding(true)}
                className="mt-2 font-medium text-brand-600 underline"
              >
                Dodaj pierwszy projekt
              </button>
            </div>
          ) : (
            <>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
                Aktywne projekty
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {shown.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
              {projects.length > shown.length && (
                <button
                  onClick={() => navigate("/projekty")}
                  className="mt-4 flex items-center gap-1.5 font-medium text-brand-600"
                >
                  Zobacz wszystkie ({projects.length}){" "}
                  <ArrowRight size={16} />
                </button>
              )}
            </>
          )}
        </div>
      </main>

      <ProjectForm
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={(id) => {
          if (id) navigate(`/projekt/${id}`);
          else reload();
        }}
      />
    </div>
  );
}
