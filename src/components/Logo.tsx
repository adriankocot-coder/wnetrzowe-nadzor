import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";

// Placeholder logo — póki co serduszko. Łatwo podmienić na docelowy znak.
export function Logo({
  withText = true,
  className,
}: {
  withText?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-brand-ink shadow-sm">
        <Heart size={18} fill="currentColor" strokeWidth={0} />
      </span>
      {withText && (
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold text-ink">
            wnetrzowe.pl
          </span>
          <span className="block text-xs text-muted">nadzór autorski</span>
        </span>
      )}
    </span>
  );
}
