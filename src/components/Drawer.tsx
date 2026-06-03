import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  FolderKanban,
  Search,
  History,
  X,
  ChevronDown,
  IdCard,
  Settings,
  LogOut,
} from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { repo, type ProjectSummary } from "@/data/repository";
import { getSettings } from "@/lib/settings";
import { isSupabaseConfigured, supabase } from "@/data/supabase/client";
import { cn } from "@/lib/cn";

export function Drawer({
  open,
  onClose,
  onOpenSearch,
  onOpenCard,
}: {
  open: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
  onOpenCard: () => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [email, setEmail] = useState<string | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(
    location.pathname.startsWith("/projekt")
  );

  useEffect(() => {
    if (!open) return;
    repo
      .listProjects()
      .then((all) => setProjects(all.filter((p) => p.status === "active")));
    if (isSupabaseConfigured && supabase)
      supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function openCard() {
    onClose();
    if (getSettings().businessCardDataUrl) onOpenCard();
    else navigate("/ustawienia");
  }

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-[55] bg-slate-950/40 backdrop-blur-sm transition-opacity",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-[56] flex w-[84%] max-w-[330px] flex-col bg-surface shadow-pop transition-transform duration-200 safe-top safe-bottom",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <Link to="/" onClick={onClose} aria-label="Ekran powitalny">
            <Logo />
          </Link>
          <button
            onClick={onClose}
            aria-label="Zamknij menu"
            className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-inset"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
          {/* Projekty — rozwijane */}
          <button
            onClick={() => setProjectsOpen((v) => !v)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium text-ink hover:bg-inset"
          >
            <FolderKanban size={19} className="text-muted" />
            <span className="flex-1">Projekty</span>
            <ChevronDown
              size={17}
              className={cn(
                "text-faint transition-transform",
                projectsOpen && "rotate-180"
              )}
            />
          </button>

          {projectsOpen && (
            <div className="mb-1 ml-4 space-y-0.5 border-l border-line pl-3">
              <SubLink to="/projekty" end onClick={onClose}>
                Wszystkie projekty
              </SubLink>
              {projects.map((p) => (
                <SubLink
                  key={p.id}
                  to={`/projekt/${p.id}`}
                  onClick={onClose}
                >
                  {p.name}
                </SubLink>
              ))}
              {projects.length === 0 && (
                <p className="px-3 py-2 text-sm text-faint">Brak projektów</p>
              )}
            </div>
          )}

          <ItemButton
            icon={<Search size={19} />}
            label="Szukaj"
            onClick={() => {
              onClose();
              onOpenSearch();
            }}
          />
          <ItemButton
            icon={<IdCard size={19} />}
            label="Wizytówka"
            onClick={openCard}
          />
          <ItemLink to="/historia" icon={<History size={19} />} label="Historia zmian" onClick={onClose} />
          <ItemLink to="/ustawienia" icon={<Settings size={19} />} label="Ustawienia" onClick={onClose} />
        </nav>

        <div className="border-t border-line px-4 py-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
            Motyw
          </p>
          <ThemeToggle />

          {isSupabaseConfigured && supabase && (
            <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
              <span className="min-w-0 flex-1 truncate text-sm text-muted">
                {email ?? "Zalogowano"}
              </span>
              <button
                onClick={() => supabase!.auth.signOut()}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted hover:bg-inset hover:text-ink"
              >
                <LogOut size={16} /> Wyloguj
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function ItemButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium text-ink hover:bg-inset"
    >
      <span className="text-muted">{icon}</span>
      {label}
    </button>
  );
}

function ItemLink({
  to,
  icon,
  label,
  onClick,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition",
          isActive ? "bg-brand-500/10 text-brand-700" : "text-ink hover:bg-inset"
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className={isActive ? "text-brand-600" : "text-muted"}>
            {icon}
          </span>
          {label}
        </>
      )}
    </NavLink>
  );
}

function SubLink({
  to,
  end,
  onClick,
  children,
}: {
  to: string;
  end?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "block truncate rounded-lg px-3 py-2 text-sm transition",
          isActive
            ? "bg-brand-500/10 font-medium text-brand-700"
            : "text-muted hover:bg-inset hover:text-ink"
        )
      }
    >
      {children}
    </NavLink>
  );
}
