import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { UserCheck } from "lucide-react";
import { Input, Field } from "@/components/ui/Input";
import { RichEditor } from "@/components/ui/RichEditor";
import { RoomMultiSelect } from "@/components/ui/RoomMultiSelect";
import { MultiSelect } from "@/components/ui/MultiSelect";
import { repo } from "@/data/repository";
import type { Contact, DesignDecision, Room } from "@/types";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function DecisionForm({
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
  initial?: DesignDecision;
  onSaved: () => void;
}) {
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(todayIso());
  const [roomIds, setRoomIds] = useState<string[]>([]);
  const [decision, setDecision] = useState("");
  const [description, setDescription] = useState("");
  const [reason, setReason] = useState("");
  const [approvedByIds, setApprovedByIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setNumber(String(initial.number));
      setDate(initial.date);
      setRoomIds(initial.roomIds ?? []);
      setDecision(initial.decision);
      setDescription(initial.description ?? "");
      setReason(initial.reason);
      setApprovedByIds(initial.approvedByContactIds ?? []);
    } else {
      setDate(todayIso());
      setRoomIds([]);
      setDecision("");
      setDescription("");
      setReason("");
      setApprovedByIds([]);
      repo.nextDecisionNumber(projectId).then((n) => setNumber(String(n)));
    }
  }, [open, initial, projectId]);

  const numberValue = Number(number);
  const valid =
    decision.trim().length > 0 &&
    Number.isFinite(numberValue) &&
    numberValue > 0 &&
    date.length > 0;

  async function save() {
    if (!valid || saving) return;
    setSaving(true);
    try {
      const payload = {
        number: Math.trunc(numberValue),
        date,
        roomIds,
        decision,
        description,
        reason,
        approvedByContactIds: approvedByIds,
      };
      if (initial) {
        await repo.updateDecision(initial.id, payload);
      } else {
        await repo.createDecision(projectId, payload);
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
      title={initial ? "Edytuj decyzję" : "Nowa decyzja"}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Numer" hint="auto — można zmienić">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
            />
          </Field>
          <Field label="Data">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Pomieszczenia" hint="opcjonalnie — można wybrać kilka">
          <RoomMultiSelect
            rooms={rooms}
            selected={roomIds}
            onChange={setRoomIds}
          />
        </Field>

        <Field label="Decyzja">
          <RichEditor
            value={decision}
            onChange={setDecision}
            placeholder="np. Zmiana układu oświetlenia w salonie na liniowe"
            autoFocus
          />
        </Field>

        <Field label="Opis">
          <RichEditor
            value={description}
            onChange={setDescription}
            placeholder="Dodatkowe szczegóły, kontekst, ustalenia…"
          />
        </Field>

        <Field label="Powód">
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="np. prośba inwestora"
          />
        </Field>

        <Field label="Zatwierdzili" hint="można wybrać kilka osób">
          <MultiSelect
            options={contacts.map((c) => ({
              id: c.id,
              label: c.person,
              sub: c.company ?? undefined,
            }))}
            selected={approvedByIds}
            onChange={setApprovedByIds}
            placeholder="— brak —"
            emptyText={'Brak kontaktów — dodaj je w zakładce „Dane".'}
            icon={<UserCheck size={14} />}
          />
        </Field>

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
            {initial ? "Zapisz" : "Dodaj decyzję"}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
