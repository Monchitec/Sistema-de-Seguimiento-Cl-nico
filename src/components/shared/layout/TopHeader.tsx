"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ClipboardList, LayoutGrid, Plus, Printer, Save, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AdmissionYearFilter } from "@/components/shared/layout/AdmissionYearFilter";
import { Input } from "@/components/shared/ui/Input";
import { TestResultsPatientSearch } from "@/components/test-results/TestResultsPatientSearch";
import { cn } from "@/lib/cn";

function getModuleTitle(pathname: string, isMobileHome: boolean): string {
  if (isMobileHome) {
    return "SSC";
  }
  if (pathname.startsWith("/hc-ingreso")) {
    return "HCL y Nota de Ingreso";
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

  const router = useRouter();
  const isHomeRoute = pathname === "/";
  const isHcRoute = pathname.startsWith("/hc-ingreso");
  const selectedPatientId = searchParams.get("patientId");
  const isNewHcParam = searchParams.get("nuevo") === "1";
  const isHcWorkspace = isHcRoute && (Boolean(selectedPatientId) || isNewHcParam);
  const isMobileHome = isHomeRoute && searchParams.get("vista") !== "pacientes";
  const hasPatientHeaderSearch =
    isHcWorkspace ||
    pathname.startsWith("/laboratorio") ||
    pathname.startsWith("/imagenes-estudios") ||
    pathname.startsWith("/interacciones-reportes") ||
    pathname.startsWith("/epicrisis") ||
    pathname.startsWith("/resultados-pruebas");
  const title = getModuleTitle(pathname, isMobileHome);

  const [hcSaveState, setHcSaveState] = useState<"saved" | "saving">("saved");
  const [hcListQuery, setHcListQuery] = useState("");
  const isHcListRoute = isHcRoute && !isHcWorkspace;

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("hc-ingreso:list-search", { detail: hcListQuery }),
    );
  }, [hcListQuery]);

  useEffect(() => {
    const onStatus = (e: Event) => {
      const detail = (e as CustomEvent<{ savedState?: "saved" | "saving" }>)
        .detail;
      if (detail?.savedState) {
        setHcSaveState(detail.savedState);
      }
    };
    window.addEventListener("hc-ingreso:status", onStatus);
    return () => {
      window.removeEventListener("hc-ingreso:status", onStatus);
    };
  }, []);

  return (
    <header
      className={cn(
        "border-border bg-surface/95 sticky top-0 z-20 border-b px-3 py-2.5 backdrop-blur-sm transition-colors sm:px-6 sm:py-3",
        (isHomeRoute ||
          pathname.startsWith("/lista-pacientes") ||
          pathname.startsWith("/hc-ingreso")) &&
          "md:hidden",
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

            {isHcWorkspace ? (
              <>
                <button
                  type="button"
                  onClick={() => router.replace("/hc-ingreso")}
                  title="Volver a la lista de HCL de Ingreso"
                  className="text-muted-foreground hover:text-foreground hover:bg-muted inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                  <span className="hidden sm:inline">Lista</span>
                </button>
                {!selectedPatientId ? (
                  <span className="border-primary-border bg-primary-soft text-primary inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-bold">
                    Nueva HC
                  </span>
                ) : (
                  <span className="border-border bg-muted text-muted-foreground inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium">
                    <Check className="h-3 w-3 text-emerald-600" strokeWidth={2.25} />
                    <span>
                      {hcSaveState === "saving" ? "Guardando..." : "Guardado"}
                    </span>
                  </span>
                )}
              </>
            ) : null}
          </div>

          {/* Buscador integrado a la derecha del título en tablet/escritorio */}
          {isHcListRoute ? (
            <div className="hidden min-w-0 flex-1 md:block">
              <div className="relative w-full md:max-w-md lg:max-w-lg">
                <Search
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <Input
                  type="text"
                  value={hcListQuery}
                  onChange={(e) => setHcListQuery(e.target.value)}
                  placeholder="Buscar por HCL, Nombre, Apellido o Cama..."
                  aria-label="Buscar paciente en HCL de Ingreso"
                  className="py-1.5 pr-8 pl-9 text-xs sm:py-2 sm:text-sm"
                />
                {hcListQuery ? (
                  <button
                    type="button"
                    onClick={() => setHcListQuery("")}
                    aria-label="Limpiar búsqueda"
                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer p-1"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                ) : null}
              </div>
            </div>
          ) : hasPatientHeaderSearch ? (
            <div className="hidden min-w-0 flex-1 md:block">
              <TestResultsPatientSearch />
            </div>
          ) : null}

          <div className="md:hidden">
            {isHcWorkspace ? (
              <HcHeaderActions isNewHc={!selectedPatientId} />
            ) : isHcListRoute ? (
              <button
                type="button"
                onClick={() => router.replace("/hc-ingreso?nuevo=1")}
                className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold shadow-xs transition-colors"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                <span>Nueva HC</span>
              </button>
            ) : (
              <AdmissionYearFilter />
            )}
          </div>
        </div>

        {/* Buscador compacto en segunda línea de la cabecera en móvil */}
        {isHcListRoute ? (
          <div className="md:hidden">
            <div className="relative w-full">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                strokeWidth={1.75}
              />
              <Input
                type="text"
                value={hcListQuery}
                onChange={(e) => setHcListQuery(e.target.value)}
                placeholder="Buscar por HCL, Nombre, Apellido o Cama..."
                aria-label="Buscar paciente en HCL de Ingreso"
                className="py-1.5 pr-8 pl-9 text-xs"
              />
              {hcListQuery ? (
                <button
                  type="button"
                  onClick={() => setHcListQuery("")}
                  aria-label="Limpiar búsqueda"
                  className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer p-1"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              ) : null}
            </div>
          </div>
        ) : hasPatientHeaderSearch ? (
          <div className="md:hidden">
            <TestResultsPatientSearch />
          </div>
        ) : null}

        <div className="hidden shrink-0 md:block">
          {isHcWorkspace ? (
            <HcHeaderActions isNewHc={!selectedPatientId} />
          ) : isHcListRoute ? (
            <button
              type="button"
              onClick={() => router.replace("/hc-ingreso?nuevo=1")}
              className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-xs transition-colors"
            >
              <Plus className="h-4 w-4" strokeWidth={2.25} />
              <span>Nueva HC</span>
            </button>
          ) : (
            <AdmissionYearFilter />
          )}
        </div>
      </div>
    </header>
  );
}

function HcHeaderActions({ isNewHc }: { isNewHc: boolean }) {
  const trigger = (action: "save" | "preview") => {
    window.dispatchEvent(
      new CustomEvent("hc-ingreso:action", { detail: action }),
    );
  };

  return (
    <div className="flex items-center gap-1.5">
      {isNewHc ? (
        <button
          type="button"
          onClick={() => trigger("save")}
          title="Registrar paciente y guardar HC"
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-xs transition-colors"
        >
          <Save className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Guardar</span>
        </button>
      ) : null}

      <button
        type="button"
        onClick={() => trigger("preview")}
        title="Vista previa para imprimir o exportar"
        className="border-border bg-card text-foreground hover:bg-muted inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors"
      >
        <Printer className="h-3.5 w-3.5" strokeWidth={1.85} />
        <span className="hidden sm:inline">Vista previa</span>
      </button>
    </div>
  );
}

export function TopHeader() {
  return (
    <Suspense fallback={null}>
      <TopHeaderContent />
    </Suspense>
  );
}
