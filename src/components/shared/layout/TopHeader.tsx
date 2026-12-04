"use client";

import { ClipboardList } from "lucide-react";
import { usePathname } from "next/navigation";
import { LiveClock } from "@/components/shared/layout/LiveClock";

function getModuleTitle(pathname: string): string {
  if (pathname.startsWith("/informacion-familiar")) {
    return "Información Familiar";
  }
  if (pathname.startsWith("/interacciones-reportes")) {
    return "Interacciones y Reportes";
  }
  if (pathname.startsWith("/ajustes")) {
    return "Ajustes";
  }
  return "Lista de Pacientes";
}

export function TopHeader() {
  const pathname = usePathname();
  if (pathname === "/") {
    return null;
  }

  const title = getModuleTitle(pathname);

  return (
    <header className="border-border bg-surface sticky top-0 z-20 border-b px-3 py-2.5 transition-colors sm:px-6 sm:py-3">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="bg-primary text-primary-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 md:hidden">
            <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <h1 className="text-foreground truncate text-sm font-bold tracking-tight sm:text-lg">
            {title}
          </h1>
        </div>

        <LiveClock />
      </div>
    </header>
  );
}
