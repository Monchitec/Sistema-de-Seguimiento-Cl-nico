"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  ClipboardPlus,
  FileImage,
  FileText,
  FlaskConical,
  Plus,
  ScrollText,
  Search,
  User,
  X,
} from "lucide-react";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Badge } from "@/components/shared/ui/Badge";
import { Input } from "@/components/shared/ui/Input";
import { getPatientLabAlertStats } from "@/lib/labAnalytics";
import { getPatientFullName } from "@/lib/patient";
import { matchesPatientQuery } from "@/lib/workflow";

export function TestResultsPatientSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    yearPatients: patients,
    tasks,
    labRecords,
    reports,
    epicrisisRecords,
    hcIngresoRecords,
  } = usePendingStore();

  const selectedPatientId = searchParams.get("patientId");
  const isHcIngresoRoute = pathname.startsWith("/hc-ingreso");
  const isReportsRoute = pathname.startsWith("/interacciones-reportes");
  const isEpicrisisRoute = pathname.startsWith("/epicrisis");
  const basePath = isHcIngresoRoute
    ? "/hc-ingreso"
    : pathname.startsWith("/imagenes-estudios")
      ? "/imagenes-estudios"
      : isReportsRoute
        ? "/interacciones-reportes"
        : isEpicrisisRoute
          ? "/epicrisis"
          : "/laboratorio";

  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const comboboxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDropdownOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        comboboxRef.current &&
        !comboboxRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isDropdownOpen]);

  const activePatient = useMemo(() => {
    if (!selectedPatientId) return null;
    return patients.find((p) => p.id === selectedPatientId) ?? null;
  }, [patients, selectedPatientId]);

  const filteredPatients = useMemo(
    () =>
      patients.filter(
        (patient) =>
          (!isEpicrisisRoute || patient.status === "discharged") &&
          matchesPatientQuery(patient, searchQuery),
      ),
    [patients, isEpicrisisRoute, searchQuery],
  );

  function getPatientAttachmentCount(patientId: string): number {
    const target = patients.find((p) => p.id === patientId);
    const directCount = target?.attachments?.length ?? 0;
    const taskCount = tasks
      .filter((t) => t.patientId === patientId)
      .reduce((acc, task) => acc + (task.attachments?.length ?? 0), 0);
    return directCount + taskCount;
  }

  function buildUrl(nextPatientId: string | null): string {
    if (!nextPatientId) return basePath;
    return `${basePath}?patientId=${encodeURIComponent(nextPatientId)}`;
  }

  function handleSelectPatient(patientId: string) {
    setSearchQuery("");
    setIsDropdownOpen(false);
    router.replace(buildUrl(patientId));
  }

  function handleClearPatient() {
    setSearchQuery("");
    setIsDropdownOpen(true);
    router.replace(buildUrl(null));
  }

  if (patients.length === 0) return null;

  return (
    <div ref={comboboxRef} className="relative w-full md:max-w-md lg:max-w-lg">
      {activePatient ? (
        <div className="border-primary-border bg-primary-soft flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <User
              className="text-primary h-3.5 w-3.5 shrink-0"
              strokeWidth={2}
            />
            <span className="text-foreground truncate text-xs font-bold sm:text-sm">
              {getPatientFullName(activePatient)}
            </span>
            <Badge
              variant="primary"
              className="rounded-md px-1.5 py-0 text-[11px]"
            >
              {activePatient.bedNumber}
            </Badge>
            <span className="text-muted-foreground hidden font-mono text-xs tabular-nums sm:inline">
              HCL {activePatient.dni}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClearPatient}
            title="Cambiar paciente"
            aria-label="Cambiar paciente seleccionado"
            className="border-primary-border bg-card text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold shadow-2xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Cambiar</span>
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            strokeWidth={1.75}
          />
          <Input
            type="text"
            value={searchQuery}
            onFocus={() => setIsDropdownOpen(true)}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setIsDropdownOpen(true);
            }}
            placeholder="Buscar paciente por HCL, nombre o cama..."
            aria-label="Buscar paciente por HCL, nombre o cama"
            aria-expanded={isDropdownOpen}
            role="combobox"
            aria-controls="header-test-results-patient-listbox"
            className="py-1.5 pr-8 pl-9 text-xs sm:py-2 sm:text-sm"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Limpiar búsqueda"
              className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer p-1"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          ) : null}
        </div>
      )}

      {/* Lista desplegable interactiva de pacientes */}
      {isDropdownOpen && !activePatient ? (
        <div
          id="header-test-results-patient-listbox"
          role="listbox"
          className="border-border bg-surface animate-fade-up absolute right-0 left-0 z-40 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border p-1.5 shadow-xl"
        >
          {isHcIngresoRoute ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setIsDropdownOpen(false);
                router.replace(buildUrl(null));
              }}
              className="border-primary-border bg-primary-soft/60 text-primary hover:bg-primary-soft mb-1 flex w-full cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
              <span>Crear nueva HC (paciente nuevo)</span>
            </button>
          ) : null}

          {filteredPatients.length === 0 ? (
            <div className="text-muted-foreground px-3 py-4 text-center text-xs">
              No se encontraron pacientes que coincidan con &ldquo;
              {searchQuery}&rdquo;.
            </div>
          ) : (
            filteredPatients.map((patient) => {
              const labStats = getPatientLabAlertStats(labRecords, patient.id);
              const imgCount = getPatientAttachmentCount(patient.id);
              const reportCount = reports.filter(
                (r) => r.patientId === patient.id,
              ).length;

              return (
                <button
                  key={patient.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => handleSelectPatient(patient.id)}
                  className="hover:bg-muted focus-visible:bg-muted flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-none"
                >
                  <div className="min-w-0">
                    <div className="text-foreground truncate text-sm font-bold">
                      {getPatientFullName(patient)}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-muted-foreground font-mono tabular-nums">
                        HCL {patient.dni}
                      </span>
                      {isHcIngresoRoute ? (
                        <span className="text-muted-foreground inline-flex items-center gap-1">
                          <ClipboardPlus
                            className="h-3 w-3 shrink-0"
                            strokeWidth={1.85}
                          />
                          <span>
                            {hcIngresoRecords[patient.id]
                              ? "HC guardada"
                              : "Sin HCL de Ingreso"}
                          </span>
                        </span>
                      ) : isReportsRoute ? (
                        <span className="text-muted-foreground inline-flex items-center gap-1 tabular-nums">
                          <FileText
                            className="h-3 w-3 shrink-0"
                            strokeWidth={1.85}
                          />
                          <span>{reportCount}</span>
                        </span>
                      ) : isEpicrisisRoute ? (
                        <span className="text-muted-foreground inline-flex items-center gap-1">
                          <ScrollText
                            className="h-3 w-3 shrink-0"
                            strokeWidth={1.85}
                          />
                          <span>
                            {epicrisisRecords[patient.id]
                              ? "Epicrisis guardada"
                              : "Sin epicrisis"}
                          </span>
                        </span>
                      ) : (
                        <>
                          <span className="text-muted-foreground inline-flex items-center gap-1 tabular-nums">
                            <FlaskConical
                              className="h-3 w-3 shrink-0"
                              strokeWidth={1.85}
                            />
                            <span>{labStats.totalRecords}</span>
                          </span>
                          <span className="text-muted-foreground inline-flex items-center gap-1 tabular-nums">
                            <FileImage
                              className="h-3 w-3 shrink-0"
                              strokeWidth={1.85}
                            />
                            <span>{imgCount}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <Badge
                    variant="primary"
                    className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold"
                  >
                    {patient.bedNumber}
                  </Badge>
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
