"use client";

import { Clock } from "lucide-react";
import { useClock } from "@/hooks/useClock";
import { cn } from "@/lib/cn";

export interface LiveClockProps {
  variant?: "default" | "sidebar";
}

export function LiveClock({ variant = "default" }: LiveClockProps) {
  const clock = useClock();
  const isSidebar = variant === "sidebar";

  return (
    <div
      aria-live="off"
      className={cn(
        "border-primary-border bg-primary-soft flex items-center border",
        isSidebar
          ? "min-w-0 flex-1 overflow-hidden rounded-xl px-3 py-1.5"
          : "shrink-0 gap-2 rounded-xl px-2.5 py-1.5 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-2",
      )}
    >
      {!isSidebar ? (
        <Clock
          className="text-primary hidden h-5 w-5 shrink-0 sm:block"
          strokeWidth={1.75}
        />
      ) : null}
      <div
        className={cn(
          "leading-tight",
          isSidebar ? "min-w-0 flex-1 text-left" : "text-right sm:text-left",
        )}
      >
        <div
          className={cn(
            "text-foreground font-bold tracking-tight tabular-nums",
            isSidebar ? "truncate text-base" : "text-sm sm:text-xl",
          )}
        >
          {clock ? clock.timeText : "--:--:--"}
        </div>
        <div
          title={clock ? clock.dateText : undefined}
          className={cn(
            "text-muted-foreground truncate font-medium",
            isSidebar ? "text-xs" : "max-w-[140px] text-xs sm:max-w-none",
          )}
        >
          {clock ? clock.dateText : "Sincronizando..."}
        </div>
      </div>
    </div>
  );
}
