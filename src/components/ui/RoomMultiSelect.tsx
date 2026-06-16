import { MapPin } from "lucide-react";
import type { Room } from "@/types";
import { MultiSelect } from "./MultiSelect";

// Wybór wielu pomieszczeń (raporty / decyzje) — oparty na MultiSelect.
export function RoomMultiSelect({
  rooms,
  selected,
  onChange,
}: {
  rooms: Room[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <MultiSelect
      options={rooms.map((r) => ({ id: r.id, label: r.name }))}
      selected={selected}
      onChange={onChange}
      placeholder="Wybierz pomieszczenia (opcjonalnie)"
      emptyText='Brak pomieszczeń — dodaj je w zakładce „Dane".'
      icon={<MapPin size={14} />}
    />
  );
}
