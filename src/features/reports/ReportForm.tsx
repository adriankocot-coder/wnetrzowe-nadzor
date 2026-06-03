import { useEffect, useRef, useState } from "react";
import { ImagePlus, X, Loader2 } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select, Field } from "@/components/ui/Input";
import { repo } from "@/data/repository";
import { fileToAttachment } from "@/lib/image";
import type { Contact, ReportAttachment, Room, VisitReport } from "@/types";

export function ReportForm({
  open,
  onClose,
  projectId,
  rooms,
  contacts,
  initial,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  rooms: Room[];
  contacts: Contact[];
  initial?: VisitReport;
  onSaved: () => void;
}) {
  const [stage, setStage] = useState("");
  const [roomId, setRoomId] = useState("");
  const [topic, setTopic] = useState("");
  const [agreement, setAgreement] = useState("");
  const [responsibleId, setResponsibleId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [attachments, setAttachments] = useState<ReportAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setStage(initial?.stage ?? "");
    setRoomId(initial?.roomId ?? "");
    setTopic(initial?.topic ?? "");
    setAgreement(initial?.agreement ?? "");
    setResponsibleId(initial?.responsibleContactId ?? "");
    setDueDate(initial?.dueDate ?? "");
    setTagsText((initial?.tags ?? []).join(", "));
    setAttachments(initial?.attachments ?? []);
  }, [open, initial]);

  const valid = topic.trim().length > 0;

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const added = await Promise.all(files.map(fileToAttachment));
      setAttachments((prev) => [...prev, ...added]);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  async function save() {
    if (!valid || saving) return;
    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const payload = {
        stage,
        topic,
        agreement,
        roomId: roomId || null,
        responsibleContactId: responsibleId || null,
        dueDate: dueDate || null,
        tags,
        attachments,
      };
      if (initial) {
        await repo.updateReport(initial.id, payload);
      } else {
        await repo.createReport(projectId, payload);
      }
      onSaved();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={initial ? "Edytuj raport" : "Nowy raport"}
    >
      <div className="space-y-4">
        <Field label="Temat">
          <Input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="np. Ustalenie punktów elektrycznych"
            autoFocus
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Pomieszczenie">
            <Select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
              <option value="">— całość / brak —</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Data">
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Etap prac">
          <Textarea
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            placeholder="np. Stan surowy zamknięty, trwają prace instalacyjne"
          />
        </Field>

        <Field label="Ustalenie">
          <Textarea
            value={agreement}
            onChange={(e) => setAgreement(e.target.value)}
            placeholder="Co zostało ustalone na wizycie…"
          />
        </Field>

        <Field label="Osoba odpowiedzialna">
          <Select
            value={responsibleId}
            onChange={(e) => setResponsibleId(e.target.value)}
          >
            <option value="">— brak —</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.person}
                {c.company ? ` (${c.company})` : ""}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Tagi" hint="oddzielone przecinkami, np. elektryka, pilne">
          <Input
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="elektryka, pilne"
          />
        </Field>

        {/* Załączniki */}
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-muted">
            Załączniki (zdjęcia / pliki)
          </span>
          <div className="flex flex-wrap gap-2">
            {attachments.map((a) => (
              <div
                key={a.id}
                className="relative h-20 w-20 overflow-hidden rounded-xl border border-line bg-inset"
              >
                {a.mimeType.startsWith("image/") ? (
                  <img
                    src={a.dataUrl}
                    alt={a.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="grid h-full w-full place-items-center px-1 text-center text-[10px] text-muted">
                    {a.name}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeAttachment(a.id)}
                  className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-slate-900/70 text-white"
                  aria-label="Usuń załącznik"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="grid h-20 w-20 place-items-center rounded-xl border-2 border-dashed border-line text-faint hover:border-brand-500 hover:text-brand-600"
            >
              {uploading ? (
                <Loader2 size={22} className="animate-spin" />
              ) : (
                <ImagePlus size={22} />
              )}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            className="hidden"
            onChange={onFiles}
          />
        </div>

        <div className="flex gap-2 pt-1">
          <Button
            variant="secondary"
            size="lg"
            className="flex-1"
            onClick={onClose}
          >
            Anuluj
          </Button>
          <Button
            size="lg"
            className="flex-1"
            disabled={!valid || saving || uploading}
            onClick={save}
          >
            {initial ? "Zapisz" : "Dodaj raport"}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
