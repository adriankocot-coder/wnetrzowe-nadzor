import type {
  AcceptanceItem,
  AcceptanceRoom,
  AuditAction,
  AuditEntry,
  Contact,
  Database,
  DesignDecision,
  OpenTopic,
  OpenTopicStatus,
  LinkCategory,
  Project,
  ProjectLink,
  ProjectStatus,
  ReportAttachment,
  Room,
  Visit,
  VisitReport,
} from "@/types";
import { ACCEPTANCE_TEMPLATE, CONTACT_TYPE_LABEL } from "@/types";
import { loadDb, saveDb } from "./storage";
import { formatDate, nowIso, uid } from "@/lib/utils";

// =============================================================
//  Repozytorium — jedyne miejsce dotykające warstwy danych.
//  Komponenty NIE znają localStorage. Aby przejść na Supabase,
//  podmienia się tylko implementacje tych funkcji (sygnatury bez zmian).
// =============================================================

function read(): Database {
  return loadDb();
}
function write(mutate: (db: Database) => void): Database {
  const db = read();
  mutate(db);
  saveDb(db);
  return db;
}

function touchProject(db: Database, projectId: string) {
  const p = db.projects.find((x) => x.id === projectId);
  if (p) {
    p.updatedAt = nowIso();
    p.lastActivityAt = nowIso();
  }
}

// Dopisuje wpis do historii zmian (audit log).
function audit(
  db: Database,
  entry: {
    projectId: string | null;
    entity: AuditEntry["entity"];
    entityId: string;
    action: AuditAction;
    summary: string;
  }
) {
  db.auditLog.push({ id: uid(), at: nowIso(), ...entry });
}

// ---------- Widok zagregowany dla Dashboardu ----------
export interface ProjectSummary extends Project {
  roomCount: number;
  contactCount: number;
}

export const repo = {
  // ---------------- PROJECTS ----------------
  async listProjects(): Promise<ProjectSummary[]> {
    const db = read();
    return db.projects
      .map((p) => ({
        ...p,
        roomCount: db.rooms.filter((r) => r.projectId === p.id).length,
        contactCount: db.contacts.filter((c) => c.projectId === p.id).length,
      }))
      .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
  },

  async getProject(id: string): Promise<Project | undefined> {
    return read().projects.find((p) => p.id === id);
  },

  async createProject(input: {
    name: string;
    location: string;
  }): Promise<Project> {
    const project: Project = {
      id: uid(),
      name: input.name.trim(),
      location: input.location.trim(),
      status: "active",
      createdAt: nowIso(),
      updatedAt: nowIso(),
      lastActivityAt: nowIso(),
    };
    write((db) => {
      db.projects.push(project);
      audit(db, {
        projectId: project.id,
        entity: "project",
        entityId: project.id,
        action: "created",
        summary: `Utworzono projekt „${project.name}"`,
      });
    });
    return project;
  },

  async updateProject(
    id: string,
    patch: Partial<Pick<Project, "name" | "location" | "status">>
  ): Promise<void> {
    write((db) => {
      const p = db.projects.find((x) => x.id === id);
      if (!p) return;
      Object.assign(p, patch);
      p.updatedAt = nowIso();
      p.lastActivityAt = nowIso();
      const summary = patch.status
        ? `Projekt „${p.name}" — status: ${
            patch.status === "archived" ? "archiwalny" : "aktywny"
          }`
        : `Zaktualizowano dane projektu „${p.name}"`;
      audit(db, {
        projectId: p.id,
        entity: "project",
        entityId: p.id,
        action: "updated",
        summary,
      });
    });
  },

  async setProjectStatus(id: string, status: ProjectStatus): Promise<void> {
    await this.updateProject(id, { status });
  },

  // Zapamiętuje moment ostatniego wygenerowania PDF (pkt 6). Nie zmienia
  // „ostatniej aktywności" ani historii — to czynność pomocnicza, nie edycja danych.
  async markProjectExported(id: string): Promise<void> {
    write((db) => {
      const p = db.projects.find((x) => x.id === id);
      if (p) p.lastExportAt = nowIso();
    });
  },

  async deleteProject(id: string): Promise<void> {
    write((db) => {
      const removed = db.projects.find((p) => p.id === id);
      db.projects = db.projects.filter((p) => p.id !== id);
      db.rooms = db.rooms.filter((r) => r.projectId !== id);
      db.contacts = db.contacts.filter((c) => c.projectId !== id);
      db.visitReports = db.visitReports.filter((v) => v.projectId !== id);
      db.visits = db.visits.filter((v) => v.projectId !== id);
      db.designDecisions = db.designDecisions.filter(
        (d) => d.projectId !== id
      );
      db.openTopics = db.openTopics.filter((t) => t.projectId !== id);
      const accRoomIds = db.acceptanceRooms
        .filter((a) => a.projectId === id)
        .map((a) => a.id);
      db.acceptanceRooms = db.acceptanceRooms.filter(
        (a) => a.projectId !== id
      );
      db.acceptanceItems = db.acceptanceItems.filter(
        (i) => !accRoomIds.includes(i.acceptanceRoomId)
      );
      if (removed)
        audit(db, {
          projectId: null,
          entity: "project",
          entityId: id,
          action: "deleted",
          summary: `Usunięto projekt „${removed.name}"`,
        });
    });
  },

  // ---------------- ROOMS ----------------
  async listRooms(projectId: string): Promise<Room[]> {
    return read()
      .rooms.filter((r) => r.projectId === projectId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async addRoom(
    projectId: string,
    input: { name: string; areaM2: number | null }
  ): Promise<Room> {
    const room: Room = {
      id: uid(),
      projectId,
      name: input.name.trim(),
      areaM2: input.areaM2,
      sortOrder: Date.now(),
    };
    write((db) => {
      db.rooms.push(room);
      touchProject(db, projectId);
      audit(db, {
        projectId,
        entity: "room",
        entityId: room.id,
        action: "created",
        summary: `Dodano pomieszczenie „${room.name}"`,
      });
    });
    return room;
  },

  async updateRoom(
    id: string,
    patch: Partial<Pick<Room, "name" | "areaM2">>
  ): Promise<void> {
    write((db) => {
      const r = db.rooms.find((x) => x.id === id);
      if (!r) return;
      Object.assign(r, patch);
      touchProject(db, r.projectId);
    });
  },

  async deleteRoom(id: string): Promise<void> {
    write((db) => {
      const r = db.rooms.find((x) => x.id === id);
      db.rooms = db.rooms.filter((x) => x.id !== id);
      if (r) {
        touchProject(db, r.projectId);
        audit(db, {
          projectId: r.projectId,
          entity: "room",
          entityId: r.id,
          action: "deleted",
          summary: `Usunięto pomieszczenie „${r.name}"`,
        });
      }
    });
  },

  // ---------------- CONTACTS ----------------
  async listContacts(projectId: string): Promise<Contact[]> {
    return read().contacts.filter((c) => c.projectId === projectId);
  },

  async addContact(
    projectId: string,
    input: Omit<Contact, "id" | "projectId">
  ): Promise<Contact> {
    const contact: Contact = { id: uid(), projectId, ...input };
    write((db) => {
      db.contacts.push(contact);
      touchProject(db, projectId);
      audit(db, {
        projectId,
        entity: "contact",
        entityId: contact.id,
        action: "created",
        summary: `Dodano kontakt: ${contact.person}${
          contact.company ? ` (${contact.company})` : ""
        }`,
      });
    });
    return contact;
  },

  async updateContact(
    id: string,
    patch: Partial<Omit<Contact, "id" | "projectId">>
  ): Promise<void> {
    write((db) => {
      const c = db.contacts.find((x) => x.id === id);
      if (!c) return;
      Object.assign(c, patch);
      touchProject(db, c.projectId);
    });
  },

  async deleteContact(id: string): Promise<void> {
    write((db) => {
      const c = db.contacts.find((x) => x.id === id);
      db.contacts = db.contacts.filter((x) => x.id !== id);
      if (c) {
        touchProject(db, c.projectId);
        audit(db, {
          projectId: c.projectId,
          entity: "contact",
          entityId: c.id,
          action: "deleted",
          summary: `Usunięto kontakt: ${c.person}`,
        });
      }
    });
  },

  // ---------------- VISIT REPORTS (Raporty wizyt) ----------------
  async listReports(projectId: string): Promise<VisitReport[]> {
    return read()
      .visitReports.filter((r) => r.projectId === projectId)
      .sort(
        // timeline: najpierw po terminie/dacie utworzenia (malejąco)
        (a, b) =>
          (b.dueDate ?? b.createdAt).localeCompare(a.dueDate ?? a.createdAt)
      );
  },

  async createReport(
    projectId: string,
    input: {
      stage: string;
      topic: string;
      agreement: string;
      roomIds: string[];
      responsibleContactId: string | null;
      dueDate: string | null;
      tags: string[];
      attachments: ReportAttachment[];
    }
  ): Promise<VisitReport> {
    const report: VisitReport = {
      id: uid(),
      projectId,
      roomIds: input.roomIds,
      stage: input.stage.trim(),
      topic: input.topic.trim(),
      agreement: input.agreement.trim(),
      responsibleContactId: input.responsibleContactId,
      dueDate: input.dueDate,
      tags: input.tags,
      attachments: input.attachments,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    write((db) => {
      db.visitReports.push(report);
      touchProject(db, projectId);
      audit(db, {
        projectId,
        entity: "report",
        entityId: report.id,
        action: "created",
        summary: `Dodano raport: „${report.topic}"`,
      });
    });
    return report;
  },

  async updateReport(
    id: string,
    patch: Partial<
      Pick<
        VisitReport,
        | "stage"
        | "topic"
        | "agreement"
        | "roomIds"
        | "responsibleContactId"
        | "dueDate"
        | "tags"
        | "attachments"
      >
    >
  ): Promise<void> {
    write((db) => {
      const r = db.visitReports.find((x) => x.id === id);
      if (!r) return;
      Object.assign(r, patch);
      r.updatedAt = nowIso();
      touchProject(db, r.projectId);
      audit(db, {
        projectId: r.projectId,
        entity: "report",
        entityId: r.id,
        action: "updated",
        summary: `Zmieniono raport: „${r.topic}"`,
      });
    });
  },

  async deleteReport(id: string): Promise<void> {
    write((db) => {
      const r = db.visitReports.find((x) => x.id === id);
      db.visitReports = db.visitReports.filter((x) => x.id !== id);
      if (r) {
        touchProject(db, r.projectId);
        audit(db, {
          projectId: r.projectId,
          entity: "report",
          entityId: r.id,
          action: "deleted",
          summary: `Usunięto raport: „${r.topic}"`,
        });
      }
    });
  },

  // ---------------- VISITS (Wizyty na budowie) ----------------
  async listVisits(projectId: string): Promise<Visit[]> {
    return read()
      .visits.filter((v) => v.projectId === projectId)
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  async addVisit(projectId: string, date: string): Promise<Visit> {
    const visit: Visit = {
      id: uid(),
      projectId,
      date,
      createdAt: nowIso(),
    };
    write((db) => {
      db.visits.push(visit);
      touchProject(db, projectId);
      audit(db, {
        projectId,
        entity: "visit",
        entityId: visit.id,
        action: "created",
        summary: `Dodano wizytę na budowie: ${formatDate(visit.date)}`,
      });
    });
    return visit;
  },

  async deleteVisit(id: string): Promise<void> {
    write((db) => {
      const v = db.visits.find((x) => x.id === id);
      db.visits = db.visits.filter((x) => x.id !== id);
      if (v) {
        touchProject(db, v.projectId);
        audit(db, {
          projectId: v.projectId,
          entity: "visit",
          entityId: v.id,
          action: "deleted",
          summary: `Usunięto wizytę: ${formatDate(v.date)}`,
        });
      }
    });
  },

  // ---------------- DESIGN DECISIONS (Decyzje projektowe) ----------------
  async listDecisions(projectId: string): Promise<DesignDecision[]> {
    return read()
      .designDecisions.filter((d) => d.projectId === projectId)
      .sort((a, b) => b.number - a.number);
  },

  // Sugerowany kolejny numer per projekt = max + 1 (numeracja automatyczna).
  async nextDecisionNumber(projectId: string): Promise<number> {
    const nums = read()
      .designDecisions.filter((d) => d.projectId === projectId)
      .map((d) => d.number);
    return nums.length ? Math.max(...nums) + 1 : 1;
  },

  async createDecision(
    projectId: string,
    input: {
      number: number;
      date: string;
      roomIds: string[];
      decision: string;
      description: string;
      reason: string;
      approvedByContactIds: string[];
    }
  ): Promise<DesignDecision> {
    const decision: DesignDecision = {
      id: uid(),
      projectId,
      number: input.number,
      date: input.date,
      roomIds: input.roomIds,
      decision: input.decision.trim(),
      description: input.description.trim(),
      reason: input.reason.trim(),
      approvedByContactIds: input.approvedByContactIds,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    write((db) => {
      db.designDecisions.push(decision);
      touchProject(db, projectId);
      audit(db, {
        projectId,
        entity: "decision",
        entityId: decision.id,
        action: "created",
        summary: `Dodano decyzję nr ${decision.number}`,
      });
    });
    return decision;
  },

  async updateDecision(
    id: string,
    patch: Partial<
      Pick<
        DesignDecision,
        | "number"
        | "date"
        | "roomIds"
        | "decision"
        | "description"
        | "reason"
        | "approvedByContactIds"
      >
    >
  ): Promise<void> {
    write((db) => {
      const d = db.designDecisions.find((x) => x.id === id);
      if (!d) return;
      Object.assign(d, patch);
      d.updatedAt = nowIso();
      touchProject(db, d.projectId);
      audit(db, {
        projectId: d.projectId,
        entity: "decision",
        entityId: d.id,
        action: "updated",
        summary: `Zmieniono decyzję nr ${d.number}`,
      });
    });
  },

  async deleteDecision(id: string): Promise<void> {
    write((db) => {
      const d = db.designDecisions.find((x) => x.id === id);
      db.designDecisions = db.designDecisions.filter((x) => x.id !== id);
      if (d) {
        touchProject(db, d.projectId);
        audit(db, {
          projectId: d.projectId,
          entity: "decision",
          entityId: d.id,
          action: "deleted",
          summary: `Usunięto decyzję nr ${d.number}`,
        });
      }
    });
  },

  // ---------------- OPEN TOPICS (Tematy otwarte) ----------------
  async listTopics(projectId: string): Promise<OpenTopic[]> {
    return read()
      .openTopics.filter((t) => t.projectId === projectId)
      .sort((a, b) => {
        // zamknięte na dół, reszta po numerze malejąco
        const ra = a.status === "closed" ? 1 : 0;
        const rb = b.status === "closed" ? 1 : 0;
        return ra - rb || b.number - a.number;
      });
  },

  async nextTopicNumber(projectId: string): Promise<number> {
    const nums = read()
      .openTopics.filter((t) => t.projectId === projectId)
      .map((t) => t.number);
    return nums.length ? Math.max(...nums) + 1 : 1;
  },

  async createTopic(
    projectId: string,
    input: {
      number: number;
      title: string;
      description: string;
      responsibleContactId: string | null;
      dueDate: string | null;
      status: OpenTopicStatus;
    }
  ): Promise<OpenTopic> {
    const topic: OpenTopic = {
      id: uid(),
      projectId,
      number: input.number,
      title: input.title.trim(),
      description: input.description.trim(),
      responsibleContactId: input.responsibleContactId,
      dueDate: input.dueDate,
      status: input.status,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    write((db) => {
      db.openTopics.push(topic);
      touchProject(db, projectId);
      audit(db, {
        projectId,
        entity: "topic",
        entityId: topic.id,
        action: "created",
        summary: `Dodano temat nr ${topic.number}: „${topic.title}"`,
      });
    });
    return topic;
  },

  async updateTopic(
    id: string,
    patch: Partial<
      Pick<
        OpenTopic,
        | "number"
        | "title"
        | "description"
        | "responsibleContactId"
        | "dueDate"
        | "status"
      >
    >
  ): Promise<void> {
    write((db) => {
      const t = db.openTopics.find((x) => x.id === id);
      if (!t) return;
      Object.assign(t, patch);
      t.updatedAt = nowIso();
      touchProject(db, t.projectId);
      const statusLabel: Record<OpenTopicStatus, string> = {
        open: "Otwarte",
        in_progress: "W toku",
        closed: "Zamknięte",
      };
      const onlyStatus =
        patch.status !== undefined && Object.keys(patch).length === 1;
      audit(db, {
        projectId: t.projectId,
        entity: "topic",
        entityId: t.id,
        action: "updated",
        summary: onlyStatus
          ? `Temat nr ${t.number} — status: ${statusLabel[t.status]}`
          : `Zmieniono temat nr ${t.number}: „${t.title}"`,
      });
    });
  },

  // Szybka zmiana statusu inline (pkt 2.3).
  async setTopicStatus(id: string, status: OpenTopicStatus): Promise<void> {
    await this.updateTopic(id, { status });
  },

  async deleteTopic(id: string): Promise<void> {
    write((db) => {
      const t = db.openTopics.find((x) => x.id === id);
      db.openTopics = db.openTopics.filter((x) => x.id !== id);
      if (t) {
        touchProject(db, t.projectId);
        audit(db, {
          projectId: t.projectId,
          entity: "topic",
          entityId: t.id,
          action: "deleted",
          summary: `Usunięto temat nr ${t.number}: „${t.title}"`,
        });
      }
    });
  },

  // ---------------- ACCEPTANCE (Odbiory projektowe) ----------------
  async getAcceptanceByRoom(
    projectId: string,
    roomId: string
  ): Promise<AcceptanceRoom | undefined> {
    return read().acceptanceRooms.find(
      (a) => a.projectId === projectId && a.roomId === roomId
    );
  },

  // Rozpoczyna odbiór pomieszczenia: tworzy AcceptanceRoom + 16 elementów
  // z szablonu (ACCEPTANCE_TEMPLATE). Idempotentne — jeśli już istnieje, zwraca go.
  async startAcceptance(
    projectId: string,
    roomId: string
  ): Promise<AcceptanceRoom> {
    const existing = await this.getAcceptanceByRoom(projectId, roomId);
    if (existing) return existing;
    const acc: AcceptanceRoom = {
      id: uid(),
      projectId,
      roomId,
      acceptedAt: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    const items: AcceptanceItem[] = ACCEPTANCE_TEMPLATE.map((label, i) => ({
      id: uid(),
      acceptanceRoomId: acc.id,
      label,
      status: null,
      notes: "",
      acceptedDate: null,
      sortOrder: i,
    }));
    write((db) => {
      db.acceptanceRooms.push(acc);
      db.acceptanceItems.push(...items);
      touchProject(db, projectId);
      const roomName = db.rooms.find((r) => r.id === roomId)?.name ?? "—";
      audit(db, {
        projectId,
        entity: "acceptance",
        entityId: acc.id,
        action: "created",
        summary: `Rozpoczęto odbiór: ${roomName}`,
      });
    });
    return acc;
  },

  async listAcceptanceItems(
    acceptanceRoomId: string
  ): Promise<AcceptanceItem[]> {
    return read()
      .acceptanceItems.filter((i) => i.acceptanceRoomId === acceptanceRoomId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async updateAcceptanceItem(
    id: string,
    patch: Partial<Pick<AcceptanceItem, "status" | "notes" | "acceptedDate">>
  ): Promise<void> {
    write((db) => {
      const item = db.acceptanceItems.find((x) => x.id === id);
      if (!item) return;
      Object.assign(item, patch);
      const acc = db.acceptanceRooms.find(
        (a) => a.id === item.acceptanceRoomId
      );
      if (acc) {
        acc.updatedAt = nowIso();
        touchProject(db, acc.projectId);
      }
    });
  },

  // Dodaje pozycję do checklisty odbioru (tryb edycji).
  async addAcceptanceItem(
    acceptanceRoomId: string,
    label: string
  ): Promise<void> {
    write((db) => {
      const items = db.acceptanceItems.filter(
        (i) => i.acceptanceRoomId === acceptanceRoomId
      );
      const maxOrder = items.reduce((m, i) => Math.max(m, i.sortOrder), -1);
      db.acceptanceItems.push({
        id: uid(),
        acceptanceRoomId,
        label: label.trim(),
        status: null,
        notes: "",
        acceptedDate: null,
        sortOrder: maxOrder + 1,
      });
      const acc = db.acceptanceRooms.find((a) => a.id === acceptanceRoomId);
      if (acc) {
        acc.updatedAt = nowIso();
        touchProject(db, acc.projectId);
      }
    });
  },

  async deleteAcceptanceItem(itemId: string): Promise<void> {
    write((db) => {
      const item = db.acceptanceItems.find((x) => x.id === itemId);
      db.acceptanceItems = db.acceptanceItems.filter((x) => x.id !== itemId);
      if (item) {
        const acc = db.acceptanceRooms.find(
          (a) => a.id === item.acceptanceRoomId
        );
        if (acc) {
          acc.updatedAt = nowIso();
          touchProject(db, acc.projectId);
        }
      }
    });
  },

  async setAcceptanceDate(
    acceptanceRoomId: string,
    date: string | null
  ): Promise<void> {
    write((db) => {
      const acc = db.acceptanceRooms.find((a) => a.id === acceptanceRoomId);
      if (!acc) return;
      acc.acceptedAt = date;
      acc.updatedAt = nowIso();
      touchProject(db, acc.projectId);
    });
  },

  async deleteAcceptance(acceptanceRoomId: string): Promise<void> {
    write((db) => {
      const acc = db.acceptanceRooms.find((a) => a.id === acceptanceRoomId);
      const roomName = acc
        ? db.rooms.find((r) => r.id === acc.roomId)?.name ?? "—"
        : "—";
      db.acceptanceRooms = db.acceptanceRooms.filter(
        (a) => a.id !== acceptanceRoomId
      );
      db.acceptanceItems = db.acceptanceItems.filter(
        (i) => i.acceptanceRoomId !== acceptanceRoomId
      );
      if (acc) {
        touchProject(db, acc.projectId);
        audit(db, {
          projectId: acc.projectId,
          entity: "acceptance",
          entityId: acc.id,
          action: "deleted",
          summary: `Usunięto odbiór: ${roomName}`,
        });
      }
    });
  },

  // Kopiuje statusy i uwagi (po nazwie elementu) do wskazanych pomieszczeń.
  // Tworzy odbiór w pomieszczeniu docelowym, jeśli jeszcze nie istnieje.
  // Daty odbioru NIE są kopiowane (są specyficzne dla pomieszczenia).
  async copyAcceptance(
    sourceAcceptanceRoomId: string,
    targetRoomIds: string[]
  ): Promise<void> {
    const db0 = read();
    const source = db0.acceptanceRooms.find(
      (a) => a.id === sourceAcceptanceRoomId
    );
    if (!source) return;
    const sourceItems = db0.acceptanceItems.filter(
      (i) => i.acceptanceRoomId === sourceAcceptanceRoomId
    );

    for (const roomId of targetRoomIds) {
      if (roomId === source.roomId) continue;
      await this.startAcceptance(source.projectId, roomId);
    }

    write((db) => {
      const byLabel = new Map(
        sourceItems.map((i) => [i.label, i])
      );
      for (const roomId of targetRoomIds) {
        if (roomId === source.roomId) continue;
        const targetAcc = db.acceptanceRooms.find(
          (a) => a.projectId === source.projectId && a.roomId === roomId
        );
        if (!targetAcc) continue;
        const targetItems = db.acceptanceItems.filter(
          (i) => i.acceptanceRoomId === targetAcc.id
        );
        for (const ti of targetItems) {
          const src = byLabel.get(ti.label);
          if (src) {
            ti.status = src.status;
            ti.notes = src.notes;
          }
        }
      }
      touchProject(db, source.projectId);
      const srcRoom = db.rooms.find((r) => r.id === source.roomId)?.name ?? "—";
      const count = targetRoomIds.filter((r) => r !== source.roomId).length;
      audit(db, {
        projectId: source.projectId,
        entity: "acceptance",
        entityId: source.id,
        action: "updated",
        summary: `Skopiowano odbiór z „${srcRoom}" do ${count} pomieszczeń`,
      });
    });
  },

  // ---------------- LINKS (Dokumentacja / Listy) ----------------
  async listLinks(
    projectId: string,
    category: LinkCategory
  ): Promise<ProjectLink[]> {
    return read()
      .links.filter((l) => l.projectId === projectId && l.category === category)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async addLink(
    projectId: string,
    category: LinkCategory,
    input: { label: string; url: string }
  ): Promise<ProjectLink> {
    const link: ProjectLink = {
      id: uid(),
      projectId,
      category,
      label: input.label.trim(),
      url: input.url.trim(),
      createdAt: nowIso(),
    };
    write((db) => {
      db.links.push(link);
      touchProject(db, projectId);
      audit(db, {
        projectId,
        entity: "link",
        entityId: link.id,
        action: "created",
        summary: `Dodano link (${
          category === "docs" ? "Dokumentacja" : "Listy"
        }): ${link.label || link.url}`,
      });
    });
    return link;
  },

  async deleteLink(id: string): Promise<void> {
    write((db) => {
      const l = db.links.find((x) => x.id === id);
      db.links = db.links.filter((x) => x.id !== id);
      if (l) {
        touchProject(db, l.projectId);
        audit(db, {
          projectId: l.projectId,
          entity: "link",
          entityId: l.id,
          action: "deleted",
          summary: `Usunięto link: ${l.label || l.url}`,
        });
      }
    });
  },
};

// Podsumowanie odbioru pomieszczenia (widok zbiorczy).
export interface RoomAcceptanceSummary {
  acceptanceRoomId: string | null;
  started: boolean;
  total: number;
  ok: number;
  partial: number;
  no: number;
  pending: number;
  acceptedAt: string | null;
  updatedAt: string | null;
}

// Zbiorcze statusy odbiorów dla wszystkich pomieszczeń projektu.
export async function acceptanceSummary(
  projectId: string
): Promise<Record<string, RoomAcceptanceSummary>> {
  const db = loadDb();
  const accs = db.acceptanceRooms.filter((a) => a.projectId === projectId);
  const result: Record<string, RoomAcceptanceSummary> = {};
  for (const acc of accs) {
    const items = db.acceptanceItems.filter(
      (i) => i.acceptanceRoomId === acc.id
    );
    const ok = items.filter((i) => i.status === "ok").length;
    const partial = items.filter((i) => i.status === "partial").length;
    const no = items.filter((i) => i.status === "no").length;
    const pending = items.filter((i) => i.status === null).length;
    result[acc.roomId] = {
      acceptanceRoomId: acc.id,
      started: true,
      total: items.length,
      ok,
      partial,
      no,
      pending,
      acceptedAt: acc.acceptedAt,
      updatedAt: acc.updatedAt ?? null,
    };
  }
  return result;
}

export type Repo = typeof repo;

// =============================================================
//  HISTORIA ZMIAN (audit log)
// =============================================================
export async function listAudit(projectId?: string): Promise<AuditEntry[]> {
  const all = loadDb().auditLog;
  const filtered = projectId
    ? all.filter((e) => e.projectId === projectId)
    : all;
  return [...filtered].sort((a, b) => b.at.localeCompare(a.at));
}

// =============================================================
//  WYSZUKIWARKA GLOBALNA (po wszystkich encjach)
// =============================================================
export type SearchEntity =
  | "project"
  | "room"
  | "contact"
  | "report"
  | "decision"
  | "topic";

export interface SearchResult {
  entity: SearchEntity;
  projectId: string;
  projectName: string;
  title: string;
  subtitle?: string;
  tab: string; // zakładka projektu do otwarcia
}

export async function search(query: string): Promise<SearchResult[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const db = loadDb();
  const projName = new Map(db.projects.map((p) => [p.id, p.name]));
  const has = (...parts: (string | null | undefined)[]) =>
    parts.some((p) => p && p.toLowerCase().includes(q));
  const out: SearchResult[] = [];

  for (const p of db.projects) {
    if (has(p.name, p.location))
      out.push({
        entity: "project",
        projectId: p.id,
        projectName: p.name,
        title: p.name,
        subtitle: p.location,
        tab: "dane",
      });
  }
  for (const r of db.rooms) {
    if (has(r.name))
      out.push({
        entity: "room",
        projectId: r.projectId,
        projectName: projName.get(r.projectId) ?? "",
        title: r.name,
        subtitle: "Pomieszczenie",
        tab: "dane",
      });
  }
  for (const c of db.contacts) {
    const typeLabels = c.types.map((t) => CONTACT_TYPE_LABEL[t]).join(", ");
    if (has(c.person, c.company, typeLabels, c.email, c.phone))
      out.push({
        entity: "contact",
        projectId: c.projectId,
        projectName: projName.get(c.projectId) ?? "",
        title: c.person,
        subtitle: [c.company, typeLabels].filter(Boolean).join(" · ") || "Kontakt",
        tab: "dane",
      });
  }
  for (const r of db.visitReports) {
    if (has(r.topic, r.agreement, r.stage, ...r.tags))
      out.push({
        entity: "report",
        projectId: r.projectId,
        projectName: projName.get(r.projectId) ?? "",
        title: r.topic,
        subtitle: r.agreement || "Raport wizyty",
        tab: "raporty",
      });
  }
  for (const d of db.designDecisions) {
    if (has(d.decision, d.reason, `nr ${d.number}`))
      out.push({
        entity: "decision",
        projectId: d.projectId,
        projectName: projName.get(d.projectId) ?? "",
        title: `Decyzja nr ${d.number}`,
        subtitle: d.decision,
        tab: "decyzje",
      });
  }
  for (const t of db.openTopics) {
    if (has(t.title, t.description, `nr ${t.number}`))
      out.push({
        entity: "topic",
        projectId: t.projectId,
        projectName: projName.get(t.projectId) ?? "",
        title: `${t.title}`,
        subtitle: t.description || `Temat nr ${t.number}`,
        tab: "tematy",
      });
  }
  return out;
}
