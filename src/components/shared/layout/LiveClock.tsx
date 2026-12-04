"use client";

import { Clock } from "lucide-react";
import { useClock } from "@/hooks/useClock";

export function LiveClock() {
  const clock = useClock();

  return (
    <div
      aria-live="off"
      className="border-primary-border bg-primary-soft flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-2"
    >
      <Clock
        className="text-primary hidden h-5 w-5 shrink-0 sm:block"
        strokeWidth={1.75}
      />
      <div className="text-right leading-tight sm:text-left">
        <div className="text-foreground text-sm font-bold tracking-tight tabular-nums sm:text-xl">
          {clock ? clock.timeText : "--:--:--"}
        </div>
        <div className="text-muted-foreground max-w-[140px] truncate text-xs font-medium sm:max-w-none">
          {clock ? clock.dateText : "Sincronizando..."}
        </div>
      </div>
    </div>
  );
}
