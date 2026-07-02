import type {
  AcceptanceItem,
  DesignDecision,
  OpenTopic,
  Project,
  VisitReport,
} from "@/types";
import { formatDate } from "./utils";
import { toHtml } from "./richText";

export type SectionKey = "reports" | "decisions" | "topics" | "acceptance";

// Zakres dat wybrany dla sekcji (puste = bez ograniczenia).
export interface SectionRange {
  from: string;
  to: string;
}

export interface ExportData {
  project: Project;
  sections: Record<SectionKey, boolean>;
  // Zakresy per sekcja (odbiory nie mają zakresu — eksportowane w całości).
  ranges: Partial<Record<SectionKey, SectionRange>>;
  reports: VisitReport[];
  decisions: DesignDecision[];
  topics: OpenTopic[];
  acceptance: { roomName: string; acceptedAt: string | null; items: AcceptanceItem[] }[];
  roomById: Map<string, string>;
  contactById: Map<string, string>;
}

// Eksport do PDF przez stylowany dokument do druku (ukryty iframe →
// window.print → „Zapisz jako PDF"). Natywne polskie znaki, bez popupów.
export function exportProjectPdf(data: ExportData) {
  const html = buildHtml(data);

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  Object.assign(iframe.style, {
    position: "fixed",
    right: "0",
    bottom: "0",
    width: "0",
    height: "0",
    border: "0",
  });
  document.body.appendChild(iframe);

  const cleanup = () => setTimeout(() => iframe.remove(), 500);

  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) return cleanup();
    win.focus();
    win.print();
    win.onafterprint = cleanup;
    setTimeout(cleanup, 60000);
  };

  const doc = iframe.contentWindow!.document;
  doc.open();
  doc.write(html);
  doc.close();
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const TOPIC_STATUS: Record<OpenTopic["status"], string> = {
  open: "Otwarte",
  in_progress: "W toku",
  closed: "Zamknięte",
};

const ACC_STATUS: Record<string, string> = {
  ok: "Zgodne",
  partial: "Częściowo",
  no: "Nie",
};

// Pojedyncze pole karty: etykieta w osobnej linii, wartość pod spodem.
function fld(label: string, valueHtml: string): string {
  return `<div class="fld"><div class="lbl">${label}</div><div class="val">${valueHtml}</div></div>`;
}

// Stopka karty (oddzielona linią) — osoby odpowiedzialne, hasztagi,
// Powód, Zatwierdził itp. — wizualnie odseparowane od treści.
function cfoot(inner: string): string {
  return inner ? `<footer class="cfoot">${inner}</footer>` : "";
}

function rangeLabel(range: SectionRange | undefined): string {
  if (!range || (!range.from && !range.to)) return "całość";
  if (range.from && range.to)
    return `${formatDate(range.from)} – ${formatDate(range.to)}`;
  if (range.from) return `od ${formatDate(range.from)}`;
  return `do ${formatDate(range.to)}`;
}

function buildHtml(d: ExportData): string {
  const now = new Date().toLocaleString("pl-PL");
  const parts: string[] = [];

  if (d.sections.decisions) {
    parts.push(
      section(
        "Decyzje projektowe",
        d.decisions.length,
        rangeLabel(d.ranges.decisions),
        d.decisions
          .map((dec) => {
            const rooms = dec.roomIds
              .map((id) => d.roomById.get(id))
              .filter(Boolean)
              .join(", ");
            const apprNames = dec.approvedByContactIds
              .map((id) => d.contactById.get(id))
              .filter(Boolean) as string[];
            const apprLabel =
              apprNames.length > 1 ? "Zatwierdzili" : "Zatwierdził";
            return card(`
              <header class="chead"><h3>Decyzja nr ${dec.number}</h3>
                <div class="meta">${formatDate(dec.date)}${rooms ? ` · ${esc(rooms)}` : ""}</div></header>
              ${fld("Decyzja", toHtml(dec.decision))}
              ${dec.description ? fld("Opis", toHtml(dec.description)) : ""}
              ${cfoot(
                (dec.reason ? fld("Powód", esc(dec.reason)) : "") +
                  (apprNames.length
                    ? fld(apprLabel, esc(apprNames.join(", ")))
                    : "")
              )}
            `);
          })
          .join("")
      )
    );
  }

  if (d.sections.reports) {
    parts.push(
      section(
        "Raporty wizyt",
        d.reports.length,
        rangeLabel(d.ranges.reports),
        d.reports
          .map((r) => {
            const rooms = r.roomIds
              .map((id) => d.roomById.get(id))
              .filter(Boolean)
              .join(", ");
            const resp = r.responsibleContactId
              ? d.contactById.get(r.responsibleContactId)
              : null;
            const imgs = r.attachments
              .filter((a) => a.mimeType.startsWith("image/"))
              .map((a) => `<img src="${a.dataUrl}" class="att"/>`)
              .join("");
            const tags = r.tags.length
              ? `<div class="fld"><div class="lbl">Hasztagi</div><div class="val tags">${r.tags
                  .map((t) => `<span class="tag">#${esc(t)}</span>`)
                  .join("")}</div></div>`
              : "";
            return card(`
              <header class="chead"><h3>${esc(r.topic)}</h3>
                <div class="meta">${rooms ? esc(rooms) : ""}${
              r.dueDate
                ? `${rooms ? " · " : ""}Termin: ${formatDate(r.dueDate)}`
                : ""
            }</div></header>
              ${r.stage ? fld("Etap prac", toHtml(r.stage)) : ""}
              ${r.agreement ? fld("Ustalenie", toHtml(r.agreement)) : ""}
              ${cfoot(
                (resp ? fld("Odpowiedzialny", esc(resp)) : "") + tags
              )}
              ${imgs ? `<div class="atts">${imgs}</div>` : ""}
            `);
          })
          .join("")
      )
    );
  }

  if (d.sections.topics) {
    parts.push(
      section(
        "Tematy otwarte",
        d.topics.length,
        rangeLabel(d.ranges.topics),
        d.topics
          .map((t) => {
            const resp = t.responsibleContactId
              ? d.contactById.get(t.responsibleContactId)
              : null;
            return card(`
              <header class="chead"><h3>${esc(t.title)} <span class="num">nr ${t.number}</span></h3>
                <div class="meta">${TOPIC_STATUS[t.status]}${
              t.dueDate ? ` · Termin: ${formatDate(t.dueDate)}` : ""
            }</div></header>
              ${t.description ? fld("Opis", toHtml(t.description)) : ""}
              ${cfoot(resp ? fld("Odpowiedzialny", esc(resp)) : "")}
            `);
          })
          .join("")
      )
    );
  }

  if (d.sections.acceptance) {
    parts.push(
      section(
        "Odbiory projektowe",
        d.acceptance.length,
        null,
        d.acceptance
          .map((a) => {
            const rows = a.items
              .map(
                (i) => `<tr>
                  <td>${esc(i.label)}</td>
                  <td class="st st-${i.status ?? "none"}">${
                  i.status ? ACC_STATUS[i.status] : "—"
                }</td>
                  <td>${i.notes ? esc(i.notes) : ""}</td>
                </tr>`
              )
              .join("");
            return card(`
              <header class="chead"><h3>${esc(a.roomName)}</h3>
                <div class="meta">${a.acceptedAt ? `Odebrano: ${formatDate(a.acceptedAt)}` : ""}</div></header>
              <table class="acc"><thead><tr><th>Element</th><th>Status</th><th>Uwagi</th></tr></thead>
              <tbody>${rows}</tbody></table>
            `);
          })
          .join("")
      )
    );
  }

  // Stonowana paleta: grafit + odcienie szarości, akcenty tylko w statusach.
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8">
  <title>Eksport — ${esc(d.project.name)}</title>
  <style>
    *{box-sizing:border-box}
    body{font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#232830;margin:32px;font-size:13px}
    header.page{border-bottom:1.5px solid #343a45;padding-bottom:14px;margin-bottom:22px}
    header.page h1{font-size:21px;margin:0 0 4px;letter-spacing:-.01em}
    header.page .sub{color:#5f6672;font-size:13px}
    header.page .gen{color:#9aa1ac;font-size:11px;margin-top:8px}
    h2.section{font-size:12px;margin:26px 0 12px;color:#343a45;text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid #e2e4e9;padding-bottom:7px}
    h2.section .num{margin-left:6px}
    h2.section .range{float:right;color:#9aa1ac;font-weight:400;text-transform:none;letter-spacing:0}
    .card{border:1px solid #e2e4e9;border-radius:8px;padding:14px 16px;margin-bottom:12px;page-break-inside:avoid}
    .chead{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #eef0f3}
    .chead h3{font-size:14.5px;margin:0;color:#232830}
    .num{color:#9aa1ac;font-weight:400;font-size:11px}
    .meta{color:#5f6672;font-size:11.5px;white-space:nowrap}
    .fld{margin:0 0 10px}
    .fld:last-child{margin-bottom:0}
    .lbl{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:#9aa1ac;margin-bottom:2px}
    .val{line-height:1.55}
    .val p{margin:3px 0}
    .val ul,.val ol{margin:4px 0;padding-left:22px}
    .val ul{list-style:disc}.val ol{list-style:decimal}
    .val li{margin:2px 0}
    .val strong,.val b{font-weight:700}
    .cfoot{margin-top:10px;padding-top:10px;border-top:1px solid #eef0f3}
    .tags{display:flex;flex-wrap:wrap;gap:6px}
    .tag{display:inline-block;background:#f1f2f5;color:#5f6672;font-size:11px;padding:2px 8px;border-radius:999px}
    .atts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .att{width:150px;height:112px;object-fit:cover;border-radius:6px;border:1px solid #e2e4e9}
    table.acc{width:100%;border-collapse:collapse;margin-top:2px;font-size:12px}
    table.acc th,table.acc td{border:1px solid #e2e4e9;padding:5px 8px;text-align:left;vertical-align:top}
    table.acc th{background:#f6f7f9;font-weight:600;color:#343a45}
    .st{font-weight:600;white-space:nowrap}
    .st-ok{color:#3f7d5d}.st-partial{color:#a16207}.st-no{color:#b91c1c}.st-none{color:#9aa1ac}
    .empty{color:#9aa1ac;font-style:italic}
    footer.page{margin-top:28px;color:#9aa1ac;font-size:11px;text-align:center}
  </style></head>
  <body>
    <header class="page">
      <h1>Dokumentacja nadzoru — ${esc(d.project.name)}</h1>
      <div class="sub">${esc(d.project.location)}</div>
      <div class="gen">Wygenerowano: ${now}</div>
    </header>
    ${parts.join("") || "<p class='empty'>Brak danych do wyeksportowania.</p>"}
    <footer class="page">wnetrzowe.pl — nadzór autorski</footer>
  </body></html>`;
}

function section(
  title: string,
  count: number,
  range: string | null,
  body: string
): string {
  return `<h2 class="section">${title}<span class="num">${count}</span>${
    range ? `<span class="range">${range}</span>` : ""
  }</h2>${body || "<p class='empty'>Brak pozycji w wybranym zakresie.</p>"}`;
}

function card(inner: string): string {
  return `<article class="card">${inner}</article>`;
}
