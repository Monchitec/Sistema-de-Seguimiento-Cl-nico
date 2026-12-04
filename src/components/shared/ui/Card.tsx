import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-card border-border text-foreground rounded-2xl border",
        className,
      )}
      {...props}
    />
  );
}
