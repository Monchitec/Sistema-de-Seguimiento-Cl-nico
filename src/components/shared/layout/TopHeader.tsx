"use client";

import { Suspense } from "react";
import Link from "next/link";
import { ClipboardList, LayoutGrid } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { AdmissionYearFilter } from "@/components/shared/layout/AdmissionYearFilter";
import { TestResultsPatientSearch } from "@/components/test-results/TestResultsPatientSearch";
import { cn } from "@/lib/cn";

function getModuleTitle(pathname: string, isMobileHome: boolean): string {
  if (isMobileHome) {
    return "SSC";
  }
  if (
    pathname.startsWith("/laboratorio") ||
    pathname.startsWith("/resultados-pruebas")
  ) {
    return "Laboratorio";
  }
  if (pathname.startsWith("/imagenes-estudios")) {
    return "Imágenes y Estudios";
  }
  if (pathname.startsWith("/informacion-familiar")) {
    return "Información Familiar";
  }
  if (pathname.startsWith("/interacciones-reportes")) {
    return "Interacciones y Reportes";
  }
  if (pathname.startsWith("/epicrisis")) {
    return "Epicrisis";
  }
  if (pathname.startsWith("/ajustes")) {
    return "Ajustes";
  }
  return "Lista de Pacientes";
}

function TopHeaderContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isHomeRoute = pathname === "/";
  const isMobileHome = isHomeRoute && searchParams.get("vista") !== "pacientes";
  const hasPatientHeaderSearch =
    pathname.startsWith("/laboratorio") ||
    pathname.startsWith("/imagenes-estudios") ||
    pathname.startsWith("/interacciones-reportes") ||
    pathname.startsWith("/epicrisis") ||
    pathname.startsWith("/resultados-pruebas");
  const title = getModuleTitle(pathname, isMobileHome);

  return (
    <header
      className={cn(
        "border-border bg-surface/95 sticky top-0 z-20 border-b px-3 py-2.5 backdrop-blur-sm transition-colors sm:px-6 sm:py-3",
        isHomeRoute && "md:hidden",
      )}
    >
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 md:justify-start md:gap-4">
          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
            {isMobileHome ? (
              <div className="bg-primary text-primary-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs md:hidden">
                <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
              </div>
            ) : (
              <Link
                href="/"
                aria-label="Volver a módulos"
                className="border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold shadow-xs transition-all duration-200 focus-visible:ring-2 focus-visible:outline-none active:scale-95 md:hidden"
              >
                <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span>Módulos</span>
              </Link>
            )}

            <h1 className="text-foreground truncate text-sm font-bold tracking-tight sm:text-lg">
              {title}
            </h1>
          </div>

          {/* Buscador integrado a la derecha del título en tablet/escritorio */}
          {hasPatientHeaderSearch ? (
            <div className="hidden min-w-0 flex-1 md:block">
              <TestResultsPatientSearch />
            </div>
          ) : null}

          <div className="md:hidden">
            <AdmissionYearFilter />
          </div>
        </div>

        {/* Buscador compacto en segunda línea de la cabecera en móvil */}
        {hasPatientHeaderSearch ? (
          <div className="md:hidden">
            <TestResultsPatientSearch />
          </div>
        ) : null}

        <div className="hidden shrink-0 md:block">
          <AdmissionYearFilter />
        </div>
      </div>
    </header>
  );
}

export function TopHeader() {
  return (
    <Suspense fallback={null}>
      <TopHeaderContent />
    </Suspense>
  );
}
