import { useEffect, useState } from "react";
import { Plus, Trash2, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { repo } from "@/data/repository";
import type { LinkCategory, ProjectLink } from "@/types";

function normalizeUrl(raw: string): string {
  const u = raw.trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return `https://${u}`;
}

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function LinksEditor({
  projectId,
  category,
  title,
  icon,
  hint,
  urlPlaceholder,
  onChanged,
}: {
  projectId: string;
  category: LinkCategory;
  title: string;
  icon: React.ReactNode;
  hint: string;
  urlPlaceholder: string;
  onChanged?: () => void;
}) {
  const [links, setLinks] = useState<ProjectLink[]>([]);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);

  async function reload() {
    setLinks(await repo.listLinks(projectId, category));
  }
  useEffect(() => {
    reload();
  }, [projectId, category]);

  async function add() {
    const finalUrl = normalizeUrl(url);
    if (!finalUrl) return;
    await repo.addLink(projectId, category, {
      label: label.trim() || hostLabel(finalUrl),
      url: finalUrl,
    });
    setLabel("");
    setUrl("");
    setAdding(false);
    await reload();
    onChanged?.();
  }

  function cancel() {
    setLabel("");
    setUrl("");
    setAdding(false);
  }

  async function remove(id: string) {
    await repo.deleteLink(id);
    await reload();
    onChanged?.();
  }

  return (
    <section className="rounded-2xl bg-surface p-5 shadow-card">
      <h2 className="flex items-center gap-2 font-semibold text-ink">
        <span className="text-brand-600">{icon}</span> {title}
      </h2>
      <p className="mt-0.5 text-sm text-muted">{hint}</p>

      <ul className="mt-3 space-y-2">
        {links.map((l) => (
          <li
            key={l.id}
            className="flex items-center gap-3 rounded-xl bg-inset p-3"
          >
            <a
              href={l.url}
              target="_blank"
              rel="noreferrer"
              className="flex min-w-0 flex-1 items-center gap-2 text-brand-600"
            >
              <ExternalLink size={16} className="shrink-0" />
              <span className="min-w-0">
                <span className="block truncate font-medium">{l.label}</span>
                <span className="block truncate text-xs text-muted">
                  {l.url}
                </span>
              </span>
            </a>
            <button
              onClick={() => remove(l.id)}
              aria-label="Usuń link"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-faint transition hover:bg-surface hover:text-red-600"
            >
              <Trash2 size={16} />
            </button>
          </li>
        ))}
        {links.length === 0 && (
          <li className="text-sm text-faint">Brak linków — dodaj poniżej.</li>
        )}
      </ul>

      {adding ? (
        <div className="mt-3 space-y-2 rounded-xl bg-inset p-3">
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Nazwa (opcjonalnie)"
            autoFocus
          />
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            inputMode="url"
            placeholder={urlPlaceholder}
          />
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={cancel}
            >
              <X size={16} /> Anuluj
            </Button>
            <Button className="flex-1" disabled={!url.trim()} onClick={add}>
              <Plus size={16} /> Dodaj
            </Button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line py-2.5 text-sm font-medium text-muted transition hover:border-brand-500 hover:text-brand-600"
        >
          <Plus size={18} /> Dodaj link
        </button>
      )}
    </section>
  );
}
