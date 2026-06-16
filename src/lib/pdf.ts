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

export interface ExportData {
  project: Project;
  dateFrom: string | null;
  dateTo: string | null;
  lastExportAt: string | null; // poprzednie wygenerowanie PDF (pkt 6)
  sections: Record<SectionKey, boolean>;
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

function buildHtml(d: ExportData): string {
  const now = new Date().toLocaleString("pl-PL");
  const lastExport = d.lastExportAt
    ? new Date(d.lastExportAt).toLocaleString("pl-PL")
    : null;
  const rangeLabel =
    d.dateFrom || d.dateTo
      ? `Zakres: ${d.dateFrom ? formatDate(d.dateFrom) : "…"} – ${
          d.dateTo ? formatDate(d.dateTo) : "…"
        }`
      : "Zakres: całość";

  const parts: string[] = [];

  if (d.sections.reports) {
    parts.push(
      section(
        "Raporty wizyt",
        d.reports.length,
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
            return card(`
              <div class="rhead"><h3>${esc(r.topic)}</h3>
                <div class="meta">${rooms ? `📍 ${esc(rooms)}` : ""} ${
              r.dueDate ? `· 📅 ${formatDate(r.dueDate)}` : ""
            }</div></div>
              ${r.stage ? `<div class="fld"><b>Etap prac:</b> ${toHtml(r.stage)}</div>` : ""}
              ${r.agreement ? `<div class="fld"><b>Ustalenie:</b> ${toHtml(r.agreement)}</div>` : ""}
              ${resp ? `<p><b>Odpowiedzialny:</b> ${esc(resp)}</p>` : ""}
              ${r.tags.length ? `<p class="tags">${r.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join("")}</p>` : ""}
              ${imgs ? `<div class="atts">${imgs}</div>` : ""}
            `);
          })
          .join("")
      )
    );
  }

  if (d.sections.decisions) {
    parts.push(
      section(
        "Decyzje projektowe",
        d.decisions.length,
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
              <div class="rhead"><h3>Decyzja nr ${dec.number}</h3>
                <div class="meta">📅 ${formatDate(dec.date)} ${rooms ? `· 📍 ${esc(rooms)}` : ""}</div></div>
              <div class="fld">${toHtml(dec.decision)}</div>
              ${dec.description ? `<div class="fld"><b>Opis:</b> ${toHtml(dec.description)}</div>` : ""}
              ${dec.reason ? `<p><b>Powód:</b> ${esc(dec.reason)}</p>` : ""}
              ${apprNames.length ? `<p><b>${apprLabel}:</b> ${esc(apprNames.join(", "))}</p>` : ""}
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
        d.topics
          .map((t) => {
            const resp = t.responsibleContactId
              ? d.contactById.get(t.responsibleContactId)
              : null;
            return card(`
              <div class="rhead"><h3>${esc(t.title)} <span class="num">nr ${t.number}</span></h3>
                <div class="meta">${TOPIC_STATUS[t.status]}${
              t.dueDate ? ` · 📅 ${formatDate(t.dueDate)}` : ""
            }</div></div>
              ${t.description ? `<div class="fld">${toHtml(t.description)}</div>` : ""}
              ${resp ? `<p><b>Odpowiedzialny:</b> ${esc(resp)}</p>` : ""}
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
              <div class="rhead"><h3>${esc(a.roomName)}</h3>
                <div class="meta">${a.acceptedAt ? `Odebrano: ${formatDate(a.acceptedAt)}` : ""}</div></div>
              <table class="acc"><thead><tr><th>Element</th><th>Status</th><th>Uwagi</th></tr></thead>
              <tbody>${rows}</tbody></table>
            `);
          })
          .join("")
      )
    );
  }

  return `<!doctype html><html lang="pl"><head><meta charset="utf-8">
  <title>Eksport — ${esc(d.project.name)}</title>
  <style>
    *{box-sizing:border-box}
    body{font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#14181f;margin:32px;font-size:13px}
    header{border-bottom:2px solid #4923cc;padding-bottom:12px;margin-bottom:18px}
    header h1{font-size:20px;margin:0 0 4px}
    header .sub{color:#5b6472;font-size:13px}
    header .gen{color:#97a0b0;font-size:11px;margin-top:6px}
    h2.section{font-size:15px;margin:22px 0 10px;color:#4923cc;border-bottom:1px solid #e6e8ef;padding-bottom:6px}
    .card{border:1px solid #e6e8ef;border-radius:10px;padding:12px 14px;margin-bottom:10px;page-break-inside:avoid}
    .rhead{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
    .rhead h3{font-size:14px;margin:0}
    .num{color:#97a0b0;font-weight:400;font-size:12px}
    .meta{color:#5b6472;font-size:12px;white-space:nowrap}
    p{line-height:1.5;margin:5px 0}
    .fld{margin:5px 0;line-height:1.5}
    .fld p{margin:3px 0}
    .fld ul,.fld ol{margin:4px 0;padding-left:22px}
    .fld ul{list-style:disc}.fld ol{list-style:decimal}
    .fld li{margin:2px 0}
    .fld strong,.fld b{font-weight:700}
    .tag{display:inline-block;background:#efe9fc;color:#4923cc;font-size:11px;padding:2px 8px;border-radius:999px;margin-right:6px}
    .atts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
    .att{width:150px;height:112px;object-fit:cover;border-radius:8px;border:1px solid #e6e8ef}
    table.acc{width:100%;border-collapse:collapse;margin-top:6px;font-size:12px}
    table.acc th,table.acc td{border:1px solid #e6e8ef;padding:5px 8px;text-align:left;vertical-align:top}
    table.acc th{background:#f4f6fb;font-weight:600}
    .st{font-weight:600;white-space:nowrap}
    .st-ok{color:#059669}.st-partial{color:#d97706}.st-no{color:#dc2626}.st-none{color:#97a0b0}
    .empty{color:#97a0b0;font-style:italic}
    footer{margin-top:24px;color:#97a0b0;font-size:11px;text-align:center}
  </style></head>
  <body>
    <header>
      <h1>Dokumentacja nadzoru — ${esc(d.project.name)}</h1>
      <div class="sub">${esc(d.project.location)}</div>
      <div class="gen">Wygenerowano: ${now} · ${rangeLabel}${
    lastExport ? ` · Poprzedni eksport: ${lastExport}` : ""
  }</div>
    </header>
    ${parts.join("") || "<p class='empty'>Brak danych do wyeksportowania.</p>"}
    <footer>wnetrzowe.pl — nadzór autorski</footer>
  </body></html>`;
}

function section(title: string, count: number, body: string): string {
  return `<h2 class="section">${title} <span class="num">${count}</span></h2>${
    body || "<p class='empty'>Brak pozycji w wybranym zakresie.</p>"
  }`;
}

function card(inner: string): string {
  return `<article class="card">${inner}</article>`;
}
