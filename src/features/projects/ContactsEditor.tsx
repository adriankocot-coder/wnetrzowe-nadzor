import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, Share2, Phone, Mail, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Field } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { repo } from "@/data/repository";
import { shareContact } from "@/lib/contactShare";
import type { Contact, ContactType } from "@/types";
import { CONTACT_TYPES, CONTACT_TYPE_LABEL } from "@/types";

export function ContactsEditor({
  projectId,
  onChanged,
}: {
  projectId: string;
  onChanged: () => void;
}) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | undefined>();

  async function reload() {
    setContacts(await repo.listContacts(projectId));
  }
  useEffect(() => {
    reload();
  }, [projectId]);

  async function remove(id: string) {
    if (!confirm("Usunąć kontakt?")) return;
    await repo.deleteContact(id);
    await reload();
    onChanged();
  }

  async function share(c: Contact) {
    const msg = await shareContact(c);
    if (msg) alert(msg);
  }

  function openAdd() {
    setEditing(undefined);
    setFormOpen(true);
  }
  function openEdit(c: Contact) {
    setEditing(c);
    setFormOpen(true);
  }

  return (
    <section className="rounded-2xl bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold text-ink">
          <Users size={18} className="text-brand-600" /> Kontakty
        </h2>
        <Button variant="secondary" size="sm" onClick={openAdd}>
          <Plus size={16} /> Dodaj
        </Button>
      </div>

      {contacts.length === 0 ? (
        <p className="mt-4 text-sm text-faint">Brak kontaktów.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {contacts.map((c) => (
            <li key={c.id} className="rounded-xl bg-inset p-3">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{c.person}</span>
                    {c.types.map((t) => (
                      <Badge key={t} tone="blue">
                        {CONTACT_TYPE_LABEL[t]}
                      </Badge>
                    ))}
                  </div>
                  {c.company && (
                    <p className="text-sm text-muted">{c.company}</p>
                  )}
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {c.phone && (
                      <a
                        href={`tel:${c.phone}`}
                        className="flex items-center gap-1 text-brand-600"
                      >
                        <Phone size={14} /> {c.phone}
                      </a>
                    )}
                    {c.email && (
                      <a
                        href={`mailto:${c.email}`}
                        className="flex items-center gap-1 text-brand-600"
                      >
                        <Mail size={14} /> {c.email}
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <IconBtn label="Udostępnij" onClick={() => share(c)}>
                    <Share2 size={16} />
                  </IconBtn>
                  <IconBtn label="Edytuj" onClick={() => openEdit(c)}>
                    <Pencil size={16} />
                  </IconBtn>
                  <IconBtn label="Usuń" danger onClick={() => remove(c.id)}>
                    <Trash2 size={16} />
                  </IconBtn>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ContactForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        projectId={projectId}
        initial={editing}
        onSaved={() => {
          reload();
          onChanged();
        }}
      />
    </section>
  );
}

function IconBtn({
  label,
  danger,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={
        "grid h-8 w-8 place-items-center rounded-lg text-faint transition hover:bg-surface " +
        (danger ? "hover:text-red-600" : "hover:text-ink")
      }
    >
      {children}
    </button>
  );
}

function ContactForm({
  open,
  onClose,
  projectId,
  initial,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  initial?: Contact;
  onSaved: () => void;
}) {
  const [types, setTypes] = useState<ContactType[]>(["contractor"]);
  const [company, setCompany] = useState("");
  const [person, setPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (!open) return;
    setTypes(initial?.types?.length ? initial.types : ["contractor"]);
    setCompany(initial?.company ?? "");
    setPerson(initial?.person ?? "");
    setPhone(initial?.phone ?? "");
    setEmail(initial?.email ?? "");
  }, [open, initial]);

  function toggleType(t: ContactType) {
    setTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );
  }

  const valid = person.trim().length > 0 && types.length > 0;

  async function save() {
    if (!valid) return;
    const payload = {
      types,
      company: company.trim() || null,
      person: person.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
    };
    if (initial) await repo.updateContact(initial.id, payload);
    else await repo.addContact(projectId, payload);
    onSaved();
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={initial ? "Edytuj kontakt" : "Nowy kontakt"}
    >
      <div className="space-y-4">
        <div>
          <span className="mb-1.5 block text-[13px] font-medium text-muted">
            Typ kontaktu{" "}
            <span className="font-normal text-faint">
              (można wybrać kilka)
            </span>
          </span>
          <div className="flex flex-wrap gap-2">
            {CONTACT_TYPES.map(({ key, label }) => {
              const active = types.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleType(key)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-sm font-medium transition",
                    active
                      ? "bg-brand-600 text-brand-ink"
                      : "border border-line bg-surface text-muted hover:text-ink"
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <Field label="Osoba">
          <Input
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            placeholder="Imię i nazwisko"
            autoFocus
          />
        </Field>

        <Field label="Firma" hint="opcjonalnie">
          <Input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="np. BudMax Sp. z o.o."
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Telefon">
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              placeholder="600 000 000"
            />
          </Field>
          <Field label="E-mail">
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              inputMode="email"
              placeholder="adres@firma.pl"
            />
          </Field>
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
            disabled={!valid}
            onClick={save}
          >
            {initial ? "Zapisz" : "Dodaj kontakt"}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
