import { Link } from "react-router-dom";
import { MapPin, DoorOpen, Clock } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { relativeTime } from "@/lib/utils";
import type { ProjectSummary } from "@/data/repository";

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const isActive = project.status === "active";
  return (
    <Link
      to={`/projekt/${project.id}`}
      className="block rounded-2xl bg-surface p-4 shadow-card transition hover:shadow-pop hover:-translate-y-0.5 active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold leading-snug text-ink">{project.name}</h3>
        <Badge tone={isActive ? "green" : "slate"}>
          {isActive ? "Aktywny" : "Archiwalny"}
        </Badge>
      </div>

      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
        <MapPin size={15} className="shrink-0" />
        <span className="truncate">{project.location || "—"}</span>
      </p>

      <div className="mt-3 flex items-center gap-4 text-sm text-muted">
        <span className="flex items-center gap-1.5">
          <DoorOpen size={15} />
          {project.roomCount}{" "}
          {project.roomCount === 1 ? "pomieszczenie" : "pomieszczeń"}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock size={15} />
          {relativeTime(project.lastActivityAt)}
        </span>
      </div>
    </Link>
  );
}
