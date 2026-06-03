import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  X,
  FolderKanban,
  DoorOpen,
  User,
  FileText,
  Gavel,
  ListChecks,
} from "lucide-react";
import { search, type SearchEntity, type SearchResult } from "@/data/repository";

const ENTITY_META: Record<
  SearchEntity,
  { label: string; icon: React.ReactNode }
> = {
  project: { label: "Projekty", icon: <FolderKanban size={16} /> },
  room: { label: "Pomieszczenia", icon: <DoorOpen size={16} /> },
  contact: { label: "Kontakty", icon: <User size={16} /> },
  report: { label: "Raporty", icon: <FileText size={16} /> },
  decision: { label: "Decyzje", icon: <Gavel size={16} /> },
  topic: { label: "Tematy", icon: <ListChecks size={16} /> },
};

const ORDER: SearchEntity[] = [
  "project",
  "report",
  "decision",
  "topic",
  "contact",
  "room",
];

export function GlobalSearch({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQuery("");
      setResults([]);
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    let cancelled = false;
    search(query).then((r) => !cancelled && setResults(r));
    return () => {
      cancelled = true;
    };
  }, [query]);

  const grouped = useMemo(() => {
    const map = new Map<SearchEntity, SearchResult[]>();
    for (const r of results) {
      const arr = map.get(r.entity) ?? [];
      arr.push(r);
      map.set(r.entity, arr);
    }
    return ORDER.filter((e) => map.has(e)).map(
      (e) => [e, map.get(e)!] as const
    );
  }, [results]);

  if (!open) return null;

  function go(r: SearchResult) {
    navigate(`/projekt/${r.projectId}/${r.tab}`);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-canvas">
      {/* Pasek wyszukiwania */}
      <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-3 safe-top">
        <Search size={20} className="text-faint" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Szukaj w całej aplikacji…"
          className="h-9 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint"
        />
        <button
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-inset"
          aria-label="Zamknij"
        >
          <X size={20} />
        </button>
      </div>

      {/* Wyniki */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {query.trim().length < 2 ? (
          <p className="mt-10 text-center text-sm text-muted">
            Wpisz co najmniej 2 znaki — przeszukamy projekty, raporty, decyzje,
            tematy, kontakty i pomieszczenia.
          </p>
        ) : results.length === 0 ? (
          <p className="mt-10 text-center text-sm text-muted">
            Brak wyników dla „{query}".
          </p>
        ) : (
          <div className="mx-auto max-w-2xl space-y-5">
            {grouped.map(([entity, items]) => (
              <section key={entity}>
                <h3 className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                  {ENTITY_META[entity].icon}
                  {ENTITY_META[entity].label}
                  <span className="text-faint">{items.length}</span>
                </h3>
                <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
                  {items.map((r, i) => (
                    <button
                      key={`${r.entity}-${i}`}
                      onClick={() => go(r)}
                      className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-inset"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ink">
                          {highlight(r.title, query)}
                        </p>
                        {r.subtitle && (
                          <p className="truncate text-sm text-muted">
                            {r.subtitle}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-inset px-2 py-0.5 text-xs text-muted">
                        {r.projectName}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Proste podświetlenie dopasowania (bez regexu specjalnych znaków).
function highlight(text: string, query: string) {
  const q = query.trim();
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0 || q.length < 2) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-brand-100 text-brand-700">
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  );
}
