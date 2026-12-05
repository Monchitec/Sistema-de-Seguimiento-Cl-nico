import { cn } from "@/lib/cn";
import type { PatientSide } from "@/types/patient";

export interface PatientSideBadgeProps {
  side?: PatientSide;
  className?: string;
}

export function PatientSideBadge({ side, className }: PatientSideBadgeProps) {
  const label = side === "A" ? "Lado A" : side === "Z" ? "Lado Z" : "Sin lado";
  const colorClass =
    side === "A"
      ? "border-primary-border bg-primary-soft text-primary"
      : side === "Z"
        ? "border-side-z-border bg-side-z-soft text-side-z"
        : "border-border bg-muted text-muted-foreground";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold whitespace-nowrap",
        colorClass,
        className,
      )}
    >
      {label}
    </span>
  );
}
