import { cn } from "@/lib/cn";
import { getRaceInfo } from "@/lib/patient";
import type { PatientRace } from "@/types/patient";

export interface PatientRaceBadgeProps {
  race?: PatientRace;
  className?: string;
}

export function PatientRaceBadge({ race, className }: PatientRaceBadgeProps) {
  const info = getRaceInfo(race);
  if (!info) return null;

  return (
    <span className="group relative inline-flex items-center">
      <span
        tabIndex={0}
        aria-label={`Raza: ${info.label}`}
        title={`Raza: ${info.label}`}
        className={cn(
          "border-border bg-muted text-muted-foreground hover:border-primary/40 hover:text-foreground inline-flex h-5 min-w-5 cursor-default items-center justify-center rounded-md border px-1.5 text-[11px] font-bold tracking-wide uppercase transition-colors focus:outline-none",
          className,
        )}
      >
        {info.initial}
      </span>
      <span
        role="tooltip"
        className="border-border bg-card text-foreground pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 rounded-lg border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap opacity-0 shadow-sm transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
      >
        Raza: {info.label}
      </span>
    </span>
  );
}
