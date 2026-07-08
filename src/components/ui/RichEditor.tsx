import { useCallback, useEffect, useRef, useState } from "react";
import { Bold, List } from "lucide-react";
import { cn } from "@/lib/cn";
import { sanitizeHtml, toHtml } from "@/lib/richText";

// Lekki edytor WYSIWYG (contentEditable + natywne komendy przeglądarki).
// Formatowanie widać na żywo: **prawdziwe** pogrubienie i listy z bulletem
// oraz wcięciem — bez znaczników (****/-). Treść przechowywana jako HTML.
//
// Pogrubienie jest DOMYŚLNIE WYŁĄCZONE: przy wejściu w pole normalizujemy
// stan pisania (część przeglądarek, m.in. iOS Safari, potrafi dziedziczyć
// aktywny stan bold w pustym/odzyskanym polu). Stan przycisków odzwierciedla
// `queryCommandState`, więc widać, czy formatowanie jest aktywne.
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
  const [active, setActive] = useState({ bold: false, list: false });
  // Ostatnia wartość wyemitowana przez emit(). Pozwala odróżnić „echo"
  // własnego pisania (pomijamy — inaczej resetowalibyśmy kursor) od zmiany
  // z zewnątrz (wczytanie z bazy przy otwarciu formularza), którą trzeba
  // wstawić do DOM ZAWSZE — także gdy pole ma fokus (np. przez autoFocus).
  const lastEmitted = useRef<string | null>(null);

  // Ustaw treść z propsa. Wcześniej pomijaliśmy to, gdy edytor miał fokus,
  // ale to gubiło treść w polach z autoFocus (pole „Decyzja"): fokus pojawia
  // się, zanim stan formularza zdąży dostać wartość z bazy. Teraz pomijamy
  // tylko własne echo, więc kursor przy pisaniu i tak jest bezpieczny.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (value === lastEmitted.current) return; // echo naszego onChange
    const html = toHtml(value);
    if (el.innerHTML !== html) el.innerHTML = html;
    setEmpty(isElementEmpty(el));
  }, [value]);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  // Odśwież podświetlenie przycisków wg aktualnego stanu zaznaczenia.
  const refreshActive = useCallback(() => {
    if (document.activeElement !== ref.current) return;
    try {
      setActive({
        bold: document.queryCommandState("bold"),
        list: document.queryCommandState("insertUnorderedList"),
      });
    } catch {
      /* przeglądarka bez queryCommandState — ignorujemy */
    }
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshActive);
    return () => document.removeEventListener("selectionchange", refreshActive);
  }, [refreshActive]);

  function emit() {
    const el = ref.current;
    if (!el) return;
    setEmpty(isElementEmpty(el));
    const html = isElementEmpty(el) ? "" : sanitizeHtml(el.innerHTML);
    lastEmitted.current = html; // zapamiętaj, by rozpoznać własne echo
    onChange(html);
  }

  // Wejście w pole: pogrubienie startuje WYŁĄCZONE. Niektóre przeglądarki
  // (np. iOS Safari) wchodzą w aktywny stan bold dla pustego/odzyskanego
  // contentEditable — tu go zerujemy, żeby pisanie było normalną wagą.
  function handleFocus() {
    try {
      document.execCommand("styleWithCSS", false, "false");
      if (document.queryCommandState("bold")) {
        document.execCommand("bold", false);
      }
    } catch {
      /* brak wsparcia execCommand — nic nie robimy */
    }
    refreshActive();
  }

  function exec(command: string) {
    ref.current?.focus();
    document.execCommand(command, false);
    emit();
    refreshActive();
  }

  return (
    <div className="rounded-xl border border-line bg-surface transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
      <div className="flex items-center gap-1 border-b border-line px-2 py-1.5">
        <ToolbarBtn
          label="Pogrubienie"
          active={active.bold}
          onClick={() => exec("bold")}
        >
          <Bold size={16} />
        </ToolbarBtn>
        <ToolbarBtn
          label="Lista punktowana"
          active={active.list}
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
          onFocus={handleFocus}
          onInput={emit}
          onBlur={emit}
          onKeyUp={refreshActive}
          onMouseUp={refreshActive}
          className="rich block w-full resize-y overflow-y-auto px-3.5 py-3 text-[15px] font-normal leading-relaxed text-ink outline-none"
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
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      // preventDefault utrzymuje zaznaczenie/fokus w edytorze przy kliknięciu.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-lg transition",
        active
          ? "bg-brand-500/15 text-brand-600"
          : "text-muted hover:bg-inset hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}
