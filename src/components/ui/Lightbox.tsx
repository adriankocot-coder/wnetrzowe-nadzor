import { useEffect } from "react";
import { X, Download } from "lucide-react";

// Pełnoekranowy podgląd obrazu (działa z data: URL — bez blokowanej nawigacji).
export function Lightbox({
  src,
  alt,
  downloadName,
  onClose,
}: {
  src: string | null;
  alt?: string;
  downloadName?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur"
      onClick={onClose}
    >
      <div className="absolute right-4 top-4 flex gap-2">
        {downloadName && (
          <a
            href={src}
            download={downloadName}
            onClick={(e) => e.stopPropagation()}
            aria-label="Pobierz"
            className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <Download size={20} />
          </a>
        )}
        <button
          onClick={onClose}
          aria-label="Zamknij"
          className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          <X size={22} />
        </button>
      </div>
      <img
        src={src}
        alt={alt}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] max-w-full rounded-2xl object-contain"
      />
    </div>
  );
}
