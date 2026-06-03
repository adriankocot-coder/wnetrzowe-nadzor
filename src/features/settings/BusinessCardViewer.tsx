import { useEffect } from "react";
import { X } from "lucide-react";
import { useSettings } from "@/lib/settings";

// Pełnoekranowy podgląd wizytówki (kod QR vCard) — do zeskanowania.
export function BusinessCardViewer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { businessCardDataUrl } = useSettings();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open || !businessCardDataUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-slate-950/90 p-6 backdrop-blur"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        aria-label="Zamknij"
        className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
      >
        <X size={22} />
      </button>
      <img
        src={businessCardDataUrl}
        alt="Wizytówka — kod QR vCard"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[80vh] w-auto max-w-full rounded-2xl bg-white p-4 shadow-pop"
      />
      <p className="mt-4 text-sm text-white/70">
        Zeskanuj kod, aby zapisać kontakt
      </p>
    </div>
  );
}
