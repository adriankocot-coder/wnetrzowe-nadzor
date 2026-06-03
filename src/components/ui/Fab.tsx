import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";

// Floating Action Button — szybka akcja "dodaj" (pkt 3).
export function Fab({
  onClick,
  label = "Dodaj",
  className,
}: {
  onClick: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        "fixed bottom-6 right-5 z-40 flex h-14 items-center gap-2 rounded-full bg-brand-600 pl-4 pr-5 text-brand-ink shadow-fab active:scale-95 transition",
        className
      )}
    >
      <Plus size={22} strokeWidth={2.5} />
      <span className="font-semibold">{label}</span>
    </button>
  );
}
