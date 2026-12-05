import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "neutral"
  | "primary"
  | "pending"
  | "progress"
  | "done"
  | "success"
  | "alert";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  primary: "bg-primary-soft text-primary border-primary-border",
  pending:
    "bg-status-pending-soft text-status-pending border-status-pending-border",
  progress:
    "bg-status-progress-soft text-status-progress border-status-progress-border",
  done: "bg-status-done-soft text-status-done border-status-done-border",
  success:
    "bg-status-success-soft text-status-success border-status-success-border",
  alert: "bg-status-alert-soft text-status-alert border-status-alert-border",
};

export function Badge({
  variant = "neutral",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums",
        BADGE_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
