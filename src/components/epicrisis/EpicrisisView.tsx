"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  FlaskConical,
  Printer,
  RotateCcw,
  Save,
  ScrollText,
  Users,
} from "lucide-react";
import { ClinicalHistoryForm } from "@/components/epicrisis/ClinicalHistoryForm";
import { EpicrisisPrintPreviewModal } from "@/components/epicrisis/EpicrisisPrintPreviewModal";
import { EpicrisisSheetForm } from "@/components/epicrisis/EpicrisisSheetForm";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { cn } from "@/lib/cn";
import { getLatestPatientLabOptions } from "@/lib/epicrisisLabs";
import { formatDateDMY } from "@/lib/dates";
import { getPatientFullName } from "@/lib/patient";
import {
  createDefaultEpicrisisRecord,
  type EpicrisisRecord,
} from "@/types/epicrisis";
import type { LabRecord } from "@/types/lab";
import type { Patient } from "@/types/patient";

type ActiveSheetTab = "sheet1" | "sheet2";

interface EpicrisisWorkspaceProps {
  patient: Patient;
  savedRecord: EpicrisisRecord | undefined;
  labRecords: LabRecord[];
  onSave: (record: EpicrisisRecord) => void;
  onClear: (patientId: string) => void;
}

function EpicrisisWorkspace({
  patient,
  savedRecord,
  labRecords,
  onSave,
  onClear,
}: EpicrisisWorkspaceProps) {
  const [draft, setDraft] = useState<EpicrisisRecord>(() =>
    savedRecord ? { ...savedRecord } : createDefaultEpicrisisRecord(patient),
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveSheetTab>("sheet1");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const latestLabOptions = useMemo(
    () => getLatestPatientLabOptions(labRecords, patient.id),
    [labRecords, patient.id],
  );

  function handleDraftChange(
    updater: (prev: EpicrisisRecord) => EpicrisisRecord,
  ) {
    setDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
  }

  function handleSave() {
    onSave(draft);
    setHasUnsavedChanges(false);
  }

  function handleOpenPreview() {
    if (hasUnsavedChanges) {
      onSave(draft);
      setHasUnsavedChanges(false);
    }
    setIsPreviewOpen(true);
  }

  function handleResetDraft() {
    const fresh = createDefaultEpicrisisRecord(patient);
    setDraft(fresh);
    onClear(patient.id);
    setHasUnsavedChanges(false);
  }

  const tabs: readonly { id: ActiveSheetTab; label: string }[] = [
    { id: "sheet1", label: "Hoja 1 · Historia Clínica" },
    { id: "sheet2", label: "Hoja 2 · Epicrisis" },
  ];

  return (
    <div className="space-y-4 pb-8">
      {/* Barra de navegación de hojas y acciones de guardado / exportación */}
      <div className="bg-background/95 sticky top-16 z-10 -mx-2 -mt-4 px-2 pt-4 pb-2 backdrop-blur-sm md:top-[4.5rem]">
        <Card className="mx-auto max-w-4xl p-3 shadow-sm sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Hojas del documento"
            className="bg-muted inline-flex flex-wrap items-center gap-1 rounded-xl p-1"
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "focus-visible:ring-primary cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                    selected
                      ? "bg-card text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetDraft}
              title="Limpiar datos de epicrisis de este paciente"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Limpiar</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              disabled={!hasUnsavedChanges}
              onClick={handleSave}
            >
              <Save className="h-4 w-4" strokeWidth={1.85} />
              <span>Guardar</span>
            </Button>

            <Button variant="primary" size="sm" onClick={handleOpenPreview}>
              <Printer className="h-4 w-4" strokeWidth={1.85} />
              <span>Imprimir</span>
            </Button>
          </div>
        </div>
      </Card>
      </div>

      {activeTab === "sheet1" ? (
        <ClinicalHistoryForm
          patient={patient}
          record={draft}
          onChange={handleDraftChange}
        />
      ) : (
        <EpicrisisSheetForm
          patient={patient}
          record={draft}
          latestLabOptions={latestLabOptions}
          onChange={handleDraftChange}
        />
      )}

      <EpicrisisPrintPreviewModal
        key={isPreviewOpen ? `preview-${activeTab}` : "preview-closed"}
        open={isPreviewOpen}
        patient={patient}
        record={draft}
        initialScope={activeTab}
        onClose={() => setIsPreviewOpen(false)}
      />
    </div>
  );
}

export function EpicrisisView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedPatientId = searchParams.get("patientId");

  const {
    yearPatients: patients,
    labRecords,
    epicrisisRecords,
    saveEpicrisis,
    clearEpicrisis,
  } = usePendingStore();

  const activePatient = useMemo(() => {
    if (!selectedPatientId) return null;
    return patients.find((p) => p.id === selectedPatientId) ?? null;
  }, [patients, selectedPatientId]);

  const recentDischargedPatients = useMemo(() => {
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - 3);
    const cutoffIso = cutoff.toISOString().slice(0, 10);

    return patients
      .filter((patient) => {
        if (patient.status !== "discharged") return false;
        if (!patient.dischargeDate) return true;
        return patient.dischargeDate >= cutoffIso;
      })
      .sort((a, b) =>
        (b.dischargeDate ?? "").localeCompare(a.dischargeDate ?? ""),
      );
  }, [patients]);

  if (patients.length === 0) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<Users className="h-7 w-7" strokeWidth={1.75} />}
          title="No hay pacientes registrados"
          description="Registra un paciente en Lista de Pacientes para generar su Historia Clínica y Epicrisis."
        />
      </Card>
    );
  }

  return (
    <section aria-label="Módulo de Epicrisis" className="space-y-4">
      {!activePatient ? (
        recentDischargedPatients.length === 0 ? (
          <Card className="animate-fade-up p-8">
            <EmptyState
              icon={<ScrollText className="h-7 w-7" strokeWidth={1.75} />}
              title="No hay pacientes dados de alta en los últimos 3 meses"
              description="Solo los pacientes con estado De Alta aparecen en Epicrisis. Da de alta a un paciente en Lista de Pacientes para generar su Epicrisis."
            />
          </Card>
        ) : (
          <Card className="animate-fade-up p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-foreground text-sm font-bold sm:text-base">
                  Acceso rápido · Altas de los últimos 3 meses
                </h2>
                <p className="text-muted-foreground text-xs">
                  Selecciona un paciente dado de alta para llenar o exportar su
                  Historia Clínica y Epicrisis.
                </p>
              </div>
              <Badge variant="primary" className="tabular-nums">
                {recentDischargedPatients.length}{" "}
                {recentDischargedPatients.length === 1
                  ? "paciente"
                  : "pacientes"}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {recentDischargedPatients.map((patient) => {
                const existing = epicrisisRecords[patient.id];
                const labCount = getLatestPatientLabOptions(
                  labRecords,
                  patient.id,
                ).length;

                return (
                  <button
                    key={patient.id}
                    type="button"
                    onClick={() =>
                      router.replace(
                        `/epicrisis?patientId=${encodeURIComponent(patient.id)}`,
                      )
                    }
                    className="border-border bg-card hover:border-primary-border hover:bg-card-hover focus-visible:ring-primary flex cursor-pointer flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-foreground truncate text-sm font-bold">
                          {getPatientFullName(patient)}
                        </div>
                        <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                          <span className="font-mono">HCL {patient.dni}</span>
                          {patient.dischargeDate ? (
                            <span>
                              · Alta: {formatDateDMY(patient.dischargeDate)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <Badge variant="neutral" className="shrink-0">
                        {patient.bedNumber}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {existing ? (
                        <Badge variant="done" className="tabular-nums">
                          Guardada · {existing.updatedAt || "Lista"}
                        </Badge>
                      ) : (
                        <Badge variant="neutral">Pendiente de llenar</Badge>
                      )}
                      <span className="text-muted-foreground inline-flex items-center gap-1 text-[11px] tabular-nums">
                        <FlaskConical
                          className="h-3 w-3 shrink-0"
                          strokeWidth={1.85}
                        />
                        <span>
                          {labCount} {labCount === 1 ? "prueba" : "pruebas"}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        )
      ) : (
        <EpicrisisWorkspace
          key={activePatient.id}
          patient={activePatient}
          savedRecord={epicrisisRecords[activePatient.id]}
          labRecords={labRecords}
          onSave={saveEpicrisis}
          onClear={clearEpicrisis}
        />
      )}
    </section>
  );
}
