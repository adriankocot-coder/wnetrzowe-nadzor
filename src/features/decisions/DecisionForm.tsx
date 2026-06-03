import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select, Field } from "@/components/ui/Input";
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
  const [roomId, setRoomId] = useState("");
  const [decision, setDecision] = useState("");
  const [reason, setReason] = useState("");
  const [approvedById, setApprovedById] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setNumber(String(initial.number));
      setDate(initial.date);
      setRoomId(initial.roomId ?? "");
      setDecision(initial.decision);
      setReason(initial.reason);
      setApprovedById(initial.approvedByContactId ?? "");
    } else {
      // tryb dodawania — podpowiedz kolejny numer automatyczny
      setDate(todayIso());
      setRoomId("");
      setDecision("");
      setReason("");
      setApprovedById("");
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
        roomId: roomId || null,
        decision,
        reason,
        approvedByContactId: approvedById || null,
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

        <Field label="Decyzja">
          <Textarea
            value={decision}
            onChange={(e) => setDecision(e.target.value)}
            placeholder="np. Zmiana układu oświetlenia w salonie na liniowe"
            autoFocus
          />
        </Field>

        <Field label="Powód">
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="np. prośba inwestora"
          />
        </Field>

        <Field label="Zatwierdził">
          <Select
            value={approvedById}
            onChange={(e) => setApprovedById(e.target.value)}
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
