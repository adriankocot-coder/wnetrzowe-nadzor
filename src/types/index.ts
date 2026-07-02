// =============================================================
//  MODELE DANYCH — pełny zestaw encji (pkt 5 specyfikacji)
//  W iteracji 1 UI używa: Project, Room, Contact.
//  Pozostałe encje są zdefiniowane, by schemat był kompletny
//  i gotowy pod kolejne moduły / podmianę na Supabase.
// =============================================================

export type ID = string;
export type ISODate = string; // "2026-06-02"
export type ISODateTime = string; // "2026-06-02T16:56:00.000Z"

export type ProjectStatus = "active" | "archived";

export interface Project {
  id: ID;
  name: string;
  location: string;
  status: ProjectStatus;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  lastActivityAt: ISODateTime;
  lastExportAt?: ISODateTime | null; // ostatnie wygenerowanie PDF
}

export interface Room {
  id: ID;
  projectId: ID;
  name: string;
  areaM2: number | null;
  sortOrder: number;
}

export type ContactType =
  | "investor"
  | "contractor"
  | "distributor"
  | "carpenter"
  | "other";

// Kolejność i etykiety typów kontaktu (jedno źródło prawdy dla UI).
export const CONTACT_TYPES: { key: ContactType; label: string }[] = [
  { key: "investor", label: "Inwestor" },
  { key: "contractor", label: "Wykonawca" },
  { key: "distributor", label: "Dystrybutor" },
  { key: "carpenter", label: "Stolarz" },
  { key: "other", label: "Inny" },
];

export const CONTACT_TYPE_LABEL: Record<ContactType, string> =
  Object.fromEntries(CONTACT_TYPES.map((t) => [t.key, t.label])) as Record<
    ContactType,
    string
  >;

export interface Contact {
  id: ID;
  projectId: ID;
  types: ContactType[]; // kontakt może mieć kilka typów
  company: string | null;
  person: string;
  phone: string | null;
  email: string | null;
}

// ---------- Moduły (kolejne iteracje) ----------

export interface VisitReport {
  id: ID;
  projectId: ID;
  roomIds: ID[]; // raport może dotyczyć kilku pomieszczeń
  stage: string; // Etap prac
  topic: string; // Temat
  agreement: string; // Ustalenie
  responsibleContactId: ID | null;
  dueDate: ISODate | null;
  tags: string[];
  attachments: ReportAttachment[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// Wizyta na budowie — prosta informacja „byliśmy tego dnia" (sama data).
export interface Visit {
  id: ID;
  projectId: ID;
  date: ISODate;
  createdAt: ISODateTime;
}

export interface ReportAttachment {
  id: ID;
  name: string;
  // W iteracji frontend-only: dataURL; docelowo: ścieżka w Storage.
  dataUrl: string;
  mimeType: string;
}

export interface DesignDecision {
  id: ID;
  projectId: ID;
  number: number; // auto per projekt
  date: ISODate;
  roomIds: ID[]; // decyzja może dotyczyć kilku pomieszczeń
  decision: string;
  description: string; // dodatkowy opis (pkt 8)
  reason: string;
  approvedByContactIds: ID[]; // decyzję może zatwierdzić kilka osób
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type OpenTopicStatus = "open" | "in_progress" | "closed";

export interface OpenTopic {
  id: ID;
  projectId: ID;
  number: number;
  title: string;
  description: string;
  responsibleContactId: ID | null;
  dueDate: ISODate | null;
  status: OpenTopicStatus;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type AcceptanceStatus = "ok" | "partial" | "no";

export interface AcceptanceRoom {
  id: ID;
  projectId: ID;
  roomId: ID;
  acceptedAt: ISODate | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime; // bumpowane przy każdej zmianie pozycji/daty
}

export interface AcceptanceItem {
  id: ID;
  acceptanceRoomId: ID;
  label: string;
  status: AcceptanceStatus | null;
  notes: string;
  acceptedDate: ISODate | null;
  sortOrder: number;
}

// Standardowa lista elementów odbioru (pkt 2.4)
export const ACCEPTANCE_TEMPLATE: string[] = [
  "Gniazda elektryczne",
  "Punkty wod-kan",
  "Oświetlenie",
  "Sprzęt RTV i AGD",
  "Zabudowy GK",
  "Układ podłogi",
  "Listwy przypodłogowe",
  "Układ płytek",
  "Armatura",
  "Ceramika",
  "Akcesoria",
  "Schody",
  "Stolarka meblowa",
  "Meble wolnostojące",
  "Drzwi wewnętrzne",
  "Okładziny ścienne",
];

// ---------- Linki projektu (Dokumentacja / Listy) ----------
export type LinkCategory = "docs" | "lists";

export interface ProjectLink {
  id: ID;
  projectId: ID;
  category: LinkCategory;
  label: string;
  url: string;
  createdAt: ISODateTime;
}

// ---------- Historia zmian (audit log, pkt 6) ----------
export type AuditAction = "created" | "updated" | "deleted";
export type AuditEntityType =
  | "project"
  | "room"
  | "contact"
  | "report"
  | "visit"
  | "decision"
  | "topic"
  | "acceptance"
  | "link";

export interface AuditEntry {
  id: ID;
  at: ISODateTime;
  projectId: ID | null;
  entity: AuditEntityType;
  entityId: ID;
  action: AuditAction;
  summary: string; // czytelny opis zmiany
}

// Kształt całej bazy w localStorage (docelowo tabele w Postgres).
export interface Database {
  projects: Project[];
  rooms: Room[];
  contacts: Contact[];
  visitReports: VisitReport[];
  visits: Visit[];
  designDecisions: DesignDecision[];
  openTopics: OpenTopic[];
  acceptanceRooms: AcceptanceRoom[];
  acceptanceItems: AcceptanceItem[];
  links: ProjectLink[];
  auditLog: AuditEntry[];
}
