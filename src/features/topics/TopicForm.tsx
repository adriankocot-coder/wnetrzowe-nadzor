import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Input, Select, Field } from "@/components/ui/Input";
import { RichEditor } from "@/components/ui/RichEditor";
import { repo } from "@/data/repository";
import type { Contact, OpenTopic, OpenTopicStatus } from "@/types";
import { STATUS_META, STATUS_ORDER } from "./status";
import { cn } from "@/lib/cn";

export function TopicForm({
  open,
  onClose,
  projectId,
  contacts,
  initial,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  contacts: Contact[];
  initial?: OpenTopic;
  onSaved: () => void;
}) {
  const [number, setNumber] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [responsibleId, setResponsibleId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<OpenTopicStatus>("open");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setNumber(String(initial.number));
      setTitle(initial.title);
      setDescription(initial.description);
      setResponsibleId(initial.responsibleContactId ?? "");
      setDueDate(initial.dueDate ?? "");
      setStatus(initial.status);
    } else {
      setTitle("");
      setDescription("");
      setResponsibleId("");
      setDueDate("");
      setStatus("open");
      repo.nextTopicNumber(projectId).then((n) => setNumber(String(n)));
    }
  }, [open, initial, projectId]);

  const numberValue = Number(number);
  const valid =
    title.trim().length > 0 &&
    Number.isFinite(numberValue) &&
    numberValue > 0;

  async function save() {
    if (!valid || saving) return;
    setSaving(true);
    try {
      const payload = {
        number: Math.trunc(numberValue),
        title,
        description,
        responsibleContactId: responsibleId || null,
        dueDate: dueDate || null,
        status,
      };
      if (initial) {
        await repo.updateTopic(initial.id, payload);
      } else {
        await repo.createTopic(projectId, payload);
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
      title={initial ? "Edytuj temat" : "Nowy temat"}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-[5rem_1fr] gap-3">
          <Field label="Nr" hint="auto">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
            />
          </Field>
          <Field label="Temat">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="np. Brak decyzji o kolorze grzejników"
              autoFocus
            />
          </Field>
        </div>

        <Field label="Opis">
          <RichEditor
            value={description}
            onChange={setDescription}
            placeholder="Szczegóły tematu do rozwiązania…"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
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
          <Field label="Data">
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-muted">
            Status
          </span>
          <div className="flex gap-2">
            {STATUS_ORDER.map((s) => {
              const meta = STATUS_META[s];
              const active = status === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={cn(
                    "flex-1 rounded-xl py-2.5 text-sm font-medium transition",
                    active ? meta.activeBg : "bg-inset text-muted hover:text-ink"
                  )}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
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
            disabled={!valid || saving}
            onClick={save}
          >
            {initial ? "Zapisz" : "Dodaj temat"}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
