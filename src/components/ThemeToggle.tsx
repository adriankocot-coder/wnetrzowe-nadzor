import { Moon, Sun } from "lucide-react";
import { useTheme, toggleTheme } from "@/lib/theme";
import { cn } from "@/lib/cn";

// Segmentowany przełącznik jasny / ciemny.
export function ThemeToggle() {
  const theme = useTheme();
  return (
    <div className="flex items-center gap-1 rounded-xl bg-inset p-1">
      <Opt
        active={theme === "light"}
        onClick={() => theme !== "light" && toggleTheme()}
        icon={<Sun size={16} />}
        label="Jasny"
      />
      <Opt
        active={theme === "dark"}
        onClick={() => theme !== "dark" && toggleTheme()}
        icon={<Moon size={16} />}
        label="Ciemny"
      />
    </div>
  );
}

function Opt({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium transition",
        active
          ? "bg-surface text-ink shadow-sm"
          : "text-muted hover:text-ink"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
