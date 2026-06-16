import { MapPin } from "lucide-react";
import { cn } from "@/lib/cn";

// Wyeksponowane pomieszczenia na karcie (Raporty / Decyzje) — wspólny wygląd.
export function RoomTags({
  names,
  className,
}: {
  names: string[];
  className?: string;
}) {
  if (!names.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {names.map((n, i) => (
        <span
          key={i}
          className="inline-flex items-center gap-1 rounded-lg bg-brand-500/12 px-2 py-0.5 text-xs font-semibold text-brand-700"
        >
          <MapPin size={12} /> {n}
        </span>
      ))}
    </div>
  );
}

// Etykieta sekcji w karcie (np. „Opis", „Ustalenie").
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide text-faint">
      {children}
    </p>
  );
}
