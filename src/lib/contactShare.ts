import type { Contact } from "@/types";
import { CONTACT_TYPE_LABEL } from "@/types";

function typesLabel(c: Contact): string {
  return c.types.map((t) => CONTACT_TYPE_LABEL[t]).join(", ");
}

function vcard(c: Contact): string {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${c.person}`,
    c.company ? `ORG:${c.company}` : "",
    c.types.length ? `TITLE:${typesLabel(c)}` : "",
    c.phone ? `TEL;TYPE=CELL:${c.phone}` : "",
    c.email ? `EMAIL:${c.email}` : "",
    "END:VCARD",
  ].filter(Boolean);
  return lines.join("\r\n");
}

function humanText(c: Contact): string {
  return [
    c.person,
    typesLabel(c),
    c.company,
    c.phone ? `tel: ${c.phone}` : "",
    c.email,
  ]
    .filter(Boolean)
    .join("\n");
}

// Szybkie udostępnienie kontaktu: plik vCard (jeśli wspierany) →
// Web Share (tekst) → kopia do schowka. Zwraca komunikat dla użytkownika.
export async function shareContact(c: Contact): Promise<string | null> {
  const text = humanText(c);
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  // 1) Udostępnij plik .vcf (możliwy import do kontaktów)
  try {
    const file = new File([vcard(c)], `${c.person}.vcf`, {
      type: "text/vcard",
    });
    if (nav.share && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: c.person });
      return null;
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return null;
  }

  // 2) Udostępnij tekstowo
  try {
    if (nav.share) {
      await nav.share({ title: c.person, text });
      return null;
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return null;
  }

  // 3) Kopiuj do schowka
  try {
    await navigator.clipboard.writeText(text);
    return "Skopiowano dane kontaktu do schowka.";
  } catch {
    return null;
  }
}
