import { FolderOpen, ListTodo } from "lucide-react";
import type { Project } from "@/types";
import { RoomsEditor } from "./RoomsEditor";
import { ContactsEditor } from "./ContactsEditor";
import { LinksEditor } from "./LinksEditor";

export function ProjectOverview({
  project,
  onChanged,
}: {
  project: Project;
  onChanged: () => void;
}) {
  return (
    <div className="space-y-6">
      <RoomsEditor projectId={project.id} onChanged={onChanged} />
      <ContactsEditor projectId={project.id} onChanged={onChanged} />
      <LinksEditor
        projectId={project.id}
        category="docs"
        title="Dokumentacja"
        icon={<FolderOpen size={18} />}
        hint="Linki do dokumentacji w Google Drive."
        urlPlaceholder="https://drive.google.com/…"
        onChanged={onChanged}
      />
      <LinksEditor
        projectId={project.id}
        category="lists"
        title="Listy"
        icon={<ListTodo size={18} />}
        hint="Linki do list (Kislist)."
        urlPlaceholder="https://kislist.com/…"
        onChanged={onChanged}
      />
    </div>
  );
}
