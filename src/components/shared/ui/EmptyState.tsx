import type { ReactNode } from "react";

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="bg-muted text-muted-foreground border-border mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border">
        {icon}
      </div>
      <h3 className="text-foreground text-sm font-bold">{title}</h3>
      <p className="text-muted-foreground mt-1 max-w-sm text-xs">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
