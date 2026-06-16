import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import type { SortDir } from "@/lib/utils";
import { cn } from "@/lib/cn";

// Przełącznik kierunku sortowania kart wg daty wprowadzenia.
export function SortToggle({
  dir,
  onChange,
  className,
}: {
  dir: SortDir;
  onChange: (dir: SortDir) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(dir === "desc" ? "asc" : "desc")}
      title="Sortowanie wg daty wprowadzenia"
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink",
        className
      )}
    >
      {dir === "desc" ? (
        <ArrowDownWideNarrow size={15} />
      ) : (
        <ArrowUpNarrowWide size={15} />
      )}
      {dir === "desc" ? "Najnowsze" : "Najstarsze"}
    </button>
  );
}
