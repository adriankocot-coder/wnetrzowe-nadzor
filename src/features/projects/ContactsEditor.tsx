import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Share2,
  User,
  HardHat,
  Phone,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Select, Field } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Badge } from "@/components/ui/Badge";
import { repo } from "@/data/repository";
import { shareContact } from "@/lib/contactShare";
import type { Contact, ContactType } from "@/types";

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

  const investors = contacts.filter((c) => c.type === "investor");
  const contractors = contacts.filter((c) => c.type === "contractor");

  return (
    <section className="rounded-2xl bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-ink">Kontakty</h2>
        <Button variant="secondary" size="sm" onClick={openAdd}>
          <Plus size={16} /> Dodaj
        </Button>
      </div>

      <Group
        title="Inwestor"
        icon={<User size={15} />}
        items={investors}
        onEdit={openEdit}
        onShare={share}
        onRemove={remove}
        empty="Brak danych inwestora."
      />
      <Group
        title="Wykonawcy"
        icon={<HardHat size={15} />}
        items={contractors}
        onEdit={openEdit}
        onShare={share}
        onRemove={remove}
        empty="Brak wykonawców."
      />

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

function Group({
  title,
  icon,
  items,
  onEdit,
  onShare,
  onRemove,
  empty,
}: {
  title: string;
  icon: React.ReactNode;
  items: Contact[];
  onEdit: (c: Contact) => void;
  onShare: (c: Contact) => void;
  onRemove: (id: string) => void;
  empty: string;
}) {
  return (
    <div className="mt-4">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted">
        {icon} {title}
      </p>
      {items.length === 0 ? (
        <p className="text-sm text-faint">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((c) => (
            <li key={c.id} className="rounded-xl bg-inset p-3">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink">{c.person}</span>
                    {c.role && <Badge tone="blue">{c.role}</Badge>}
                  </div>
                  {c.company && <p className="text-sm text-muted">{c.company}</p>}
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
                  <IconBtn label="Udostępnij" onClick={() => onShare(c)}>
                    <Share2 size={16} />
                  </IconBtn>
                  <IconBtn label="Edytuj" onClick={() => onEdit(c)}>
                    <Pencil size={16} />
                  </IconBtn>
                  <IconBtn label="Usuń" danger onClick={() => onRemove(c.id)}>
                    <Trash2 size={16} />
                  </IconBtn>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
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
  const [type, setType] = useState<ContactType>("contractor");
  const [company, setCompany] = useState("");
  const [person, setPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");

  useEffect(() => {
    if (!open) return;
    setType(initial?.type ?? "contractor");
    setCompany(initial?.company ?? "");
    setPerson(initial?.person ?? "");
    setPhone(initial?.phone ?? "");
    setEmail(initial?.email ?? "");
    setRole(initial?.role ?? "");
  }, [open, initial]);

  async function save() {
    if (!person.trim()) return;
    const payload = {
      type,
      company: type === "contractor" && company.trim() ? company.trim() : null,
      person: person.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      role: role.trim() || null,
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
        <Field label="Typ kontaktu">
          <Select
            value={type}
            onChange={(e) => setType(e.target.value as ContactType)}
          >
            <option value="investor">Inwestor</option>
            <option value="contractor">Wykonawca</option>
          </Select>
        </Field>

        {type === "contractor" && (
          <Field label="Firma">
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="np. BudMax Sp. z o.o."
            />
          </Field>
        )}

        <Field label="Osoba">
          <Input
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            placeholder="Imię i nazwisko"
            autoFocus
          />
        </Field>

        <Field label="Rola">
          <Input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder={
              type === "investor" ? "np. Inwestor" : "np. Kierownik budowy"
            }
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
          <Button variant="secondary" size="lg" className="flex-1" onClick={onClose}>
            Anuluj
          </Button>
          <Button
            size="lg"
            className="flex-1"
            disabled={!person.trim()}
            onClick={save}
          >
            {initial ? "Zapisz" : "Dodaj kontakt"}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
