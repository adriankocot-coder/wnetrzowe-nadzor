import { cn } from "@/lib/cn";

// =============================================================
//  Treść sformatowana (WYSIWYG) przechowywana jako HTML.
//  Obsługujemy bezpieczny podzbiór: pogrubienie + listy punktowane.
//  Stare dane (zwykły tekst / lekki markdown **bold**, "- ") są
//  konwertowane w locie, więc nic nie trzeba migrować.
// =============================================================

const ALLOWED_TAGS = new Set([
  "P",
  "BR",
  "UL",
  "OL",
  "LI",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "DIV",
  "SPAN",
]);

// Czyści HTML do dozwolonego podzbioru: usuwa skrypty/style/atrybuty,
// rozpakowuje niedozwolone tagi (zostawia ich tekst). Chroni przed XSS.
export function sanitizeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(
    `<div id="__root">${html}</div>`,
    "text/html"
  );
  const root = doc.getElementById("__root");
  if (!root) return "";
  const clean = (node: Element) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        if (el.tagName === "SCRIPT" || el.tagName === "STYLE") {
          el.remove();
          continue;
        }
        for (const attr of Array.from(el.attributes)) {
          el.removeAttribute(attr.name);
        }
        if (!ALLOWED_TAGS.has(el.tagName)) {
          while (el.firstChild) node.insertBefore(el.firstChild, el);
          node.removeChild(el);
        } else {
          clean(el);
        }
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
      }
    }
  };
  clean(root);
  return root.innerHTML;
}

export function looksLikeHtml(s: string): boolean {
  return /<\/?(p|ul|ol|li|strong|b|em|i|u|div|span|br)\b/i.test(s);
}

// ---- Konwersja starego formatu (zwykły tekst / markdown) → HTML ----
function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineMd(s: string): string {
  return escHtml(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

function mdToHtml(text: string): string {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let para: string[] = [];
  let bullets: string[] = [];
  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${para.map(inlineMd).join("<br>")}</p>`);
      para = [];
    }
  };
  const flushBullets = () => {
    if (bullets.length) {
      out.push(`<ul>${bullets.map((b) => `<li>${inlineMd(b)}</li>`).join("")}</ul>`);
      bullets = [];
    }
  };
  for (const line of lines) {
    const m = /^\s*[-*]\s+(.*)$/.exec(line);
    if (m) {
      flushPara();
      bullets.push(m[1]);
    } else {
      flushBullets();
      para.push(line);
    }
  }
  flushPara();
  flushBullets();
  return out.join("");
}

// Ujednolica dowolną przechowywaną wartość do bezpiecznego HTML
// (zarówno nowy HTML z edytora, jak i stare dane tekstowe/markdown).
export function toHtml(stored: string | null | undefined): string {
  if (!stored || !stored.trim()) return "";
  return looksLikeHtml(stored) ? sanitizeHtml(stored) : mdToHtml(stored);
}

// Render treści w UI (karty). Dziedziczy kolor/rozmiar po klasie kontenera.
export function RichContent({
  value,
  className,
}: {
  value: string | null | undefined;
  className?: string;
}) {
  const html = toHtml(value);
  if (!html) return null;
  return (
    <div
      className={cn("rich", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// Wersja czysto tekstowa (podgląd / skróty) — obsługuje HTML i stary markdown.
export function richToPlain(stored: string | null | undefined): string {
  if (!stored) return "";
  if (looksLikeHtml(stored)) {
    const doc = new DOMParser().parseFromString(stored, "text/html");
    doc.querySelectorAll("li").forEach((li) => li.prepend("• "));
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
  }
  return stored
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .trim();
}
