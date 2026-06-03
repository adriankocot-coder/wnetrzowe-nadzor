import type { AcceptanceStatus } from "@/types";

export const ACC_STATUS_ORDER: AcceptanceStatus[] = ["ok", "partial", "no"];

export const ACC_STATUS_META: Record<
  AcceptanceStatus,
  {
    label: string;
    fill: string; // aktywny przycisk (wypełnienie + tekst)
    color: string; // kolor tekstu/ikony
    dot: string; // kropka w legendzie
    bar: string; // segment paska postępu
  }
> = {
  // RAG: zielony = zgodne, bursztyn = częściowo, czerwony = nie
  ok: {
    label: "Zgodne",
    fill: "bg-emerald-500 text-white",
    color: "text-emerald-600 dark:text-emerald-400",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
  partial: {
    label: "Częściowo",
    fill: "bg-amber-500 text-white",
    color: "text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
  },
  no: {
    label: "Nie",
    fill: "bg-red-500 text-white",
    color: "text-red-600 dark:text-red-400",
    dot: "bg-red-500",
    bar: "bg-red-500",
  },
};
