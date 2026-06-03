import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Input, Field } from "@/components/ui/Input";
import { repo } from "@/data/repository";

// Formularz dodawania / edycji danych podstawowych projektu.
export function ProjectForm({
  open,
  onClose,
  onSaved,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (projectId?: string) => void;
  initial?: { id: string; name: string; location: string };
}) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(initial?.name ?? "");
      setLocation(initial?.location ?? "");
    }
  }, [open, initial]);

  const valid = name.trim().length > 0;

  async function save() {
    if (!valid || saving) return;
    setSaving(true);
    try {
      if (initial) {
        await repo.updateProject(initial.id, {
          name: name.trim(),
          location: location.trim(),
        });
        onSaved(initial.id);
      } else {
        const p = await repo.createProject({ name, location });
        onSaved(p.id);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={initial ? "Edytuj projekt" : "Nowy projekt"}
    >
      <div className="space-y-4">
        <Field label="Nazwa projektu">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="np. Apartament Mokotów"
            autoFocus
          />
        </Field>
        <Field label="Miejsce inwestycji (adres)">
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="np. ul. Puławska 120, Warszawa"
          />
        </Field>
        <div className="flex gap-2 pt-1">
          <Button variant="secondary" size="lg" className="flex-1" onClick={onClose}>
            Anuluj
          </Button>
          <Button
            size="lg"
            className="flex-1"
            disabled={!valid || saving}
            onClick={save}
          >
            {initial ? "Zapisz" : "Utwórz projekt"}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
