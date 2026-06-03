import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Fab } from "@/components/ui/Fab";
import { repo, type ProjectSummary } from "@/data/repository";
import { seedIfEmpty } from "@/data/seed";
import { ProjectCard } from "./ProjectCard";
import { ProjectForm } from "./ProjectForm";
import { cn } from "@/lib/cn";

type Filter = "active" | "archived" | "all";

export function Dashboard() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("active");
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  async function reload() {
    setProjects(await repo.listProjects());
    setLoading(false);
  }

  useEffect(() => {
    seedIfEmpty().then(reload);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchFilter = filter === "all" ? true : p.status === filter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [projects, query, filter]);

  const counts = useMemo(
    () => ({
      active: projects.filter((p) => p.status === "active").length,
      archived: projects.filter((p) => p.status === "archived").length,
      all: projects.length,
    }),
    [projects]
  );

  return (
    <div className="min-h-full pb-28">
      <AppHeader title="Projekty" subtitle="wnetrzowe.pl · nadzór autorski" back="/" />

      <main className="mx-auto max-w-3xl px-4">
        {/* Wyszukiwarka */}
        <div className="relative mt-4">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Szukaj projektu lub lokalizacji…"
            className="h-12 w-full rounded-xl border border-line bg-surface pl-11 pr-4 text-[15px] text-ink outline-none transition placeholder:text-faint focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          />
        </div>

        {/* Filtry */}
        <div className="mt-3 flex gap-2">
          {(
            [
              ["active", "Aktywne", counts.active],
              ["archived", "Archiwalne", counts.archived],
              ["all", "Wszystkie", counts.all],
            ] as [Filter, string, number][]
          ).map(([key, label, count]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn(
                "rounded-full px-3.5 py-2 text-sm font-medium transition",
                filter === key
                  ? "bg-brand-600 text-brand-ink"
                  : "border border-line bg-surface text-muted hover:text-ink"
              )}
            >
              {label} <span className="opacity-60">{count}</span>
            </button>
          ))}
        </div>

        {/* Lista kafelków */}
        {loading ? (
          <p className="mt-10 text-center text-muted">Wczytywanie…</p>
        ) : filtered.length === 0 ? (
          <EmptyState onAdd={() => setAdding(true)} hasAny={projects.length > 0} />
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filtered.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </main>

      <Fab onClick={() => setAdding(true)} label="Nowy projekt" />

      <ProjectForm
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={reload}
      />
    </div>
  );
}

function EmptyState({ onAdd, hasAny }: { onAdd: () => void; hasAny: boolean }) {
  return (
    <div className="mt-16 text-center">
      <p className="text-muted">
        {hasAny
          ? "Brak projektów dla wybranego filtra."
          : "Nie masz jeszcze żadnych projektów."}
      </p>
      {!hasAny && (
        <button
          onClick={onAdd}
          className="mt-3 font-medium text-brand-600 underline"
        >
          Dodaj pierwszy projekt
        </button>
      )}
    </div>
  );
}
