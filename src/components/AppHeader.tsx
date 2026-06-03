import { useNavigate } from "react-router-dom";
import { ChevronLeft, Menu, Search } from "lucide-react";
import { useChrome } from "./chrome";

// Sticky nagłówek: hamburger (menu boczne) + opcjonalny powrót + szukaj.
// Breadcrumb uproszczony do 1 poziomu (pkt 3).
export function AppHeader({
  title,
  subtitle,
  back,
  right,
  showSearch = true,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  right?: React.ReactNode;
  showSearch?: boolean;
}) {
  const navigate = useNavigate();
  const { openDrawer, openSearch } = useChrome();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur safe-top">
      <div className="mx-auto flex max-w-3xl items-center gap-1 px-2.5 py-2.5">
        <IconBtn onClick={openDrawer} label="Menu">
          <Menu size={22} />
        </IconBtn>

        {back !== undefined && (
          <IconBtn onClick={() => navigate(back)} label="Wstecz">
            <ChevronLeft size={24} />
          </IconBtn>
        )}

        <div className="min-w-0 flex-1 px-1">
          <h1 className="truncate text-[17px] font-semibold leading-tight text-ink">
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-[13px] text-muted">{subtitle}</p>
          )}
        </div>

        {showSearch && (
          <IconBtn onClick={openSearch} label="Szukaj">
            <Search size={20} />
          </IconBtn>
        )}
        {right}
      </div>
    </header>
  );
}

function IconBtn({
  onClick,
  label,
  children,
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-inset hover:text-ink"
    >
      {children}
    </button>
  );
}
