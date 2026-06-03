import type { OpenTopicStatus } from "@/types";

type Tone = "green" | "amber" | "red";

export const STATUS_ORDER: OpenTopicStatus[] = ["open", "in_progress", "closed"];

export const STATUS_META: Record<
  OpenTopicStatus,
  { label: string; tone: Tone; dot: string; activeBg: string }
> = {
  // RAG: czerwony = otwarte, bursztynowy = w toku, zielony = zamknięte
  open: {
    label: "Otwarte",
    tone: "red",
    dot: "bg-red-500",
    activeBg: "bg-red-600 text-white",
  },
  in_progress: {
    label: "W toku",
    tone: "amber",
    dot: "bg-amber-500",
    activeBg: "bg-amber-500 text-white",
  },
  closed: {
    label: "Zamknięte",
    tone: "green",
    dot: "bg-emerald-500",
    activeBg: "bg-emerald-600 text-white",
  },
};
