import { useEffect, useRef, useState } from "react";
import { Bold, List } from "lucide-react";
import { sanitizeHtml, toHtml } from "@/lib/richText";

// Lekki edytor WYSIWYG (contentEditable + natywne komendy przeglądarki).
// Formatowanie widać na żywo: **prawdziwe** pogrubienie i listy z bulletem
// oraz wcięciem — bez znaczników (****/-). Treść przechowywana jako HTML.
export function RichEditor({
  value,
  onChange,
  placeholder,
  autoFocus,
  minHeight = 110,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  minHeight?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [empty, setEmpty] = useState(true);

  // Ustaw treść z propsa, ale NIE w trakcie pisania (gdy edytor ma fokus),
  // żeby nie „przeskakiwał" kursor. Wywoła się przy otwarciu formularza.
  useEffect(() => {
    const el = ref.current;
    if (!el || document.activeElement === el) return;
    const html = toHtml(value);
    if (el.innerHTML !== html) el.innerHTML = html;
    setEmpty(isElementEmpty(el));
  }, [value]);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  function emit() {
    const el = ref.current;
    if (!el) return;
    setEmpty(isElementEmpty(el));
    onChange(isElementEmpty(el) ? "" : sanitizeHtml(el.innerHTML));
  }

  function exec(command: string) {
    ref.current?.focus();
    document.execCommand(command, false);
    emit();
  }

  return (
    <div className="rounded-xl border border-line bg-surface transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
      <div className="flex items-center gap-1 border-b border-line px-2 py-1.5">
        <ToolbarBtn label="Pogrubienie" onClick={() => exec("bold")}>
          <Bold size={16} />
        </ToolbarBtn>
        <ToolbarBtn
          label="Lista punktowana"
          onClick={() => exec("insertUnorderedList")}
        >
          <List size={16} />
        </ToolbarBtn>
      </div>
      <div className="relative">
        {empty && placeholder && (
          <span className="pointer-events-none absolute left-3.5 top-3 text-[15px] text-faint">
            {placeholder}
          </span>
        )}
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={placeholder}
          onInput={emit}
          onBlur={emit}
          className="rich block w-full resize-y overflow-y-auto px-3.5 py-3 text-[15px] leading-relaxed text-ink outline-none"
          style={{ minHeight }}
        />
      </div>
    </div>
  );
}

function isElementEmpty(el: HTMLElement): boolean {
  return el.textContent?.trim() === "" && !el.querySelector("li");
}

function ToolbarBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      // preventDefault utrzymuje zaznaczenie/fokus w edytorze przy kliknięciu.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-inset hover:text-ink"
    >
      {children}
    </button>
  );
}
