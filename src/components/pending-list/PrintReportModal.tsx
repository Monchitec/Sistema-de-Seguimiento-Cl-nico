"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Calendar,
  Check,
  CheckCircle2,
  FileText,
  Hourglass,
  Printer,
  Users,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Modal } from "@/components/shared/ui/Modal";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import { getPatientFullName } from "@/lib/patient";
import {
  buildPrintReportData,
  DEFAULT_PRINT_OPTIONS,
  generatePrintableReportHtml,
  getFamilyStatusLabel,
  isStudiesSectionActive,
  printClinicalReportHtml,
} from "@/lib/printReport";
import type { PrintReportOptions } from "@/lib/printReport";
import { sanitizeReportHtml } from "@/lib/sanitizeHtml";
import { getPendingStatusLabel } from "@/lib/workflow";
import type { FamilyContactRecord, FamilyFilter } from "@/types/family";
import type { Patient } from "@/types/patient";
import type { PendingTask } from "@/types/pending";
import type { ClinicalReport } from "@/types/report";

export interface PrintReportModalProps {
  open: boolean;
  patients: Patient[];
  tasks: PendingTask[];
  familyRecords: Record<string, FamilyContactRecord>;
  reports: ClinicalReport[];
  generatedAtLabel: string;
  admissionYearLabel?: string;
  onClose: () => void;
}

const FAMILY_FILTER_OPTIONS: readonly { key: FamilyFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "informed", label: "Solo informados" },
  { key: "not_informed", label: "Solo no informados" },
  { key: "unregistered", label: "Sin registrar" },
];

function CheckSquare({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
        checked
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card",
      )}
    >
      {checked ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
    </span>
  );
}

export function PrintReportModal({
  open,
  patients,
  tasks,
  familyRecords,
  reports,
  generatedAtLabel,
  admissionYearLabel,
  onClose,
}: PrintReportModalProps) {
  const [options, setOptions] = useState<PrintReportOptions>(
    DEFAULT_PRINT_OPTIONS,
  );

  const dataset = useMemo(
    () =>
      buildPrintReportData(patients, tasks, familyRecords, reports, options),
    [patients, tasks, familyRecords, reports, options],
  );
  const studiesActive = isStudiesSectionActive(options);

  function toggleOption<K extends keyof PrintReportOptions>(key: K) {
    setOptions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function handlePrintPdf() {
    const html = generatePrintableReportHtml(
      dataset,
      options,
      generatedAtLabel,
      admissionYearLabel,
    );
    printClinicalReportHtml(html);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="5xl"
      title={
        <div className="flex items-center gap-2">
          <Printer
            className="text-primary h-4 w-4 shrink-0"
            strokeWidth={1.85}
          />
          <span>Vista Previa y Exportación PDF</span>
        </div>
      }
      subtitle="Selecciona qué estados, información familiar y notas clínicas incluir antes de imprimir."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-muted-foreground text-xs tabular-nums">
            Se exportarán{" "}
            <strong className="text-foreground">
              {dataset.totals.patients}
            </strong>{" "}
            pacientes
            {studiesActive ? (
              <>
                {" "}
                ·{" "}
                <strong className="text-foreground">
                  {dataset.totals.pending +
                    dataset.totals.inProgress +
                    dataset.totals.completed}
                </strong>{" "}
                estudios
              </>
            ) : null}
            {options.includeNotes ? (
              <>
                {" "}
                ·{" "}
                <strong className="text-foreground">
                  {dataset.totals.notes}
                </strong>{" "}
                notas
              </>
            ) : null}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cerrar
            </Button>
            <Button
              size="sm"
              disabled={
                dataset.rows.length === 0 && dataset.generalReports.length === 0
              }
              onClick={handlePrintPdf}
            >
              <Printer className="h-4 w-4" strokeWidth={1.85} />
              <span>Imprimir / Guardar PDF</span>
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Panel izquierdo compacto */}
        <div className="space-y-3 lg:col-span-3">
          {/* Estados de pendientes independientes */}
          <div className="border-border bg-muted space-y-2 rounded-xl border p-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={options.includeStudies}
              onClick={() => toggleOption("includeStudies")}
              className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
            >
              <span className="text-foreground text-xs font-bold tracking-wide uppercase">
                Pendientes / Estudios
              </span>
              <CheckSquare checked={options.includeStudies} />
            </button>

            {options.includeStudies ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      {
                        key: "includePending",
                        label: "Pendiente",
                        icon: (
                          <Hourglass
                            className="text-status-pending h-3.5 w-3.5"
                            strokeWidth={2}
                          />
                        ),
                      },
                      {
                        key: "includeInProgress",
                        label: "En proceso",
                        icon: (
                          <Activity
                            className="text-status-progress h-3.5 w-3.5"
                            strokeWidth={2}
                          />
                        ),
                      },
                      {
                        key: "includeCompleted",
                        label: "Finalizado",
                        icon: (
                          <CheckCircle2
                            className="text-status-done h-3.5 w-3.5"
                            strokeWidth={2}
                          />
                        ),
                      },
                    ] as const
                  ).map((item) => {
                    const checked = options[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleOption(item.key)}
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                          checked
                            ? "border-primary-border bg-card text-foreground"
                            : "border-border bg-muted text-muted-foreground",
                        )}
                      >
                        <CheckSquare checked={checked} />
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={options.includePatientsWithoutTasks}
                  onClick={() => toggleOption("includePatientsWithoutTasks")}
                  className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2 pt-0.5 text-left text-xs font-medium"
                >
                  <CheckSquare checked={options.includePatientsWithoutTasks} />
                  <span>Incluir sin pendientes</span>
                </button>
              </>
            ) : null}
          </div>

          {/* Información Familiar: independiente de pendientes */}
          <div className="border-border bg-muted space-y-2 rounded-xl border p-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={options.showFamilyInfo}
              onClick={() => toggleOption("showFamilyInfo")}
              className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
            >
              <span className="text-foreground flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
                <Users className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                <span>Info. Familiar</span>
              </span>
              <CheckSquare checked={options.showFamilyInfo} />
            </button>

            <select
              aria-label="Filtrar pacientes por estado familiar"
              value={options.familyFilter}
              onChange={(event) =>
                setOptions((prev) => ({
                  ...prev,
                  showFamilyInfo: true,
                  familyFilter: event.target.value as FamilyFilter,
                }))
              }
              className="border-border bg-card text-foreground focus-visible:border-primary focus-visible:ring-ring w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none"
            >
              {FAMILY_FILTER_OPTIONS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {/* Interacciones y Reportes: check al lado del título */}
          <div className="border-border bg-muted space-y-2 rounded-xl border p-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={options.includeNotes}
              onClick={() => toggleOption("includeNotes")}
              className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
            >
              <span className="text-foreground flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
                <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                <span>Notas Clínicas</span>
              </span>
              <CheckSquare checked={options.includeNotes} />
            </button>

            {options.includeNotes ? (
              <button
                type="button"
                role="checkbox"
                aria-checked={options.includeGeneralNotes}
                onClick={() => toggleOption("includeGeneralNotes")}
                className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-2 text-left text-xs font-medium"
              >
                <CheckSquare checked={options.includeGeneralNotes} />
                <span>Incluir notas generales</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Panel derecho amplio: Vista previa del documento */}
        <div className="lg:col-span-9">
          <div className="border-border bg-card space-y-3 rounded-xl border p-4 shadow-sm sm:p-5">
            {/* Cabecera del documento sin cuadros KPI grandes */}
            <div className="border-primary flex flex-wrap items-start justify-between gap-3 border-b-2 pb-2.5">
              <div>
                <div className="text-primary text-xs font-bold tracking-wider uppercase">
                  SSC · Sistema de Seguimiento Clínico
                </div>
                <h3 className="text-foreground text-base font-extrabold sm:text-lg">
                  Reporte de Lista de Pacientes
                </h3>
              </div>
              <div className="text-muted-foreground text-right text-xs tabular-nums">
                {admissionYearLabel ? (
                  <div className="mb-0.5 flex justify-end">
                    <Badge
                      variant="primary"
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-bold tabular-nums"
                    >
                      <Calendar className="h-3 w-3 shrink-0" strokeWidth={2} />
                      <span>Año de Ingreso: {admissionYearLabel}</span>
                    </Badge>
                  </div>
                ) : null}
                <div>{dataset.totals.patients} pacientes en este reporte</div>
              </div>
            </div>

            {/* Tabla previa con Estudios y Estado separados */}
            {dataset.rows.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" strokeWidth={1.75} />}
                title="Sin pacientes para exportar"
                description="Ajusta los filtros de estado o información familiar para ver resultados en la vista previa."
              />
            ) : (
              <div className="border-border overflow-x-auto rounded-lg border">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-border bg-muted text-muted-foreground border-b uppercase">
                      <th className="px-2.5 py-2 font-semibold">HCL</th>
                      <th className="px-2.5 py-2 font-semibold">Paciente</th>
                      <th className="px-2.5 py-2 font-semibold">Cama</th>
                      {studiesActive ? (
                        <>
                          <th className="px-2.5 py-2 font-semibold">
                            Estudios
                          </th>
                          <th className="px-2.5 py-2 font-semibold">Estado</th>
                        </>
                      ) : null}
                      {options.showFamilyInfo ? (
                        <th className="px-2.5 py-2 font-semibold">Familiar</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-border divide-y">
                    {dataset.rows.map(
                      ({
                        patient,
                        tasks: pTasks,
                        familyRecord,
                        reports: pReps,
                      }) => {
                        const famStatus =
                          familyRecord?.status ?? "unregistered";
                        const famVariant =
                          famStatus === "informed"
                            ? "success"
                            : famStatus === "not_informed"
                              ? "alert"
                              : "neutral";

                        return (
                          <tr key={patient.id} className="align-top">
                            <td className="text-muted-foreground px-2.5 py-2 font-mono whitespace-nowrap tabular-nums">
                              {patient.dni}
                            </td>
                            <td className="text-foreground px-2.5 py-2 font-semibold">
                              <div>{getPatientFullName(patient)}</div>
                              {options.includeNotes && pReps.length > 0 ? (
                                <div className="border-primary mt-1.5 space-y-1 border-l-2 pl-2 font-normal">
                                  {pReps.map((rep) => (
                                    <div
                                      key={rep.id}
                                      className="text-muted-foreground text-xs"
                                    >
                                      <span className="font-semibold tabular-nums">
                                        {formatDateDMY(rep.date)}:
                                      </span>{" "}
                                      <span
                                        className="report-content text-foreground inline"
                                        dangerouslySetInnerHTML={{
                                          __html: sanitizeReportHtml(
                                            rep.contentHtml,
                                          ),
                                        }}
                                      />
                                    </div>
                                  ))}
                                </div>
                              ) : null}
                            </td>
                            <td className="px-2.5 py-2 whitespace-nowrap">
                              <Badge variant="primary" className="rounded-md">
                                {patient.bedNumber}
                              </Badge>
                            </td>
                            {studiesActive ? (
                              <>
                                <td className="px-2.5 py-2">
                                  {pTasks.length === 0 ? (
                                    <span className="text-muted-foreground">
                                      Sin estudios
                                    </span>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {pTasks.map((task) => (
                                        <div
                                          key={task.id}
                                          className="leading-snug"
                                        >
                                          <span className="text-foreground font-medium">
                                            {task.title}
                                          </span>{" "}
                                          <span className="text-muted-foreground tabular-nums">
                                            ({formatDateDMY(task.scheduledDate)}
                                            )
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </td>
                                <td className="px-2.5 py-2 whitespace-nowrap">
                                  {pTasks.length === 0 ? (
                                    <Badge variant="neutral">
                                      Sin pendientes
                                    </Badge>
                                  ) : (
                                    <div className="flex flex-col items-start gap-1">
                                      {pTasks.map((task) => {
                                        const variant =
                                          task.status === "pending"
                                            ? "pending"
                                            : task.status === "in_progress"
                                              ? "progress"
                                              : "done";
                                        return (
                                          <Badge
                                            key={task.id}
                                            variant={variant}
                                          >
                                            {getPendingStatusLabel(task.status)}
                                          </Badge>
                                        );
                                      })}
                                    </div>
                                  )}
                                </td>
                              </>
                            ) : null}
                            {options.showFamilyInfo ? (
                              <td className="px-2.5 py-2">
                                <Badge variant={famVariant}>
                                  {getFamilyStatusLabel(famStatus)}
                                </Badge>
                                {familyRecord?.note ? (
                                  <p className="text-muted-foreground mt-1 text-xs">
                                    {familyRecord.note}
                                  </p>
                                ) : null}
                              </td>
                            ) : null}
                          </tr>
                        );
                      },
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {options.includeNotes && dataset.generalReports.length > 0 ? (
              <div className="space-y-2 pt-1">
                <div className="text-foreground border-border border-b pb-1 text-xs font-bold uppercase">
                  Notas Generales del Turno ({dataset.generalReports.length})
                </div>
                {dataset.generalReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="border-border bg-muted space-y-1 rounded-lg border p-2.5 text-xs"
                  >
                    <div className="text-muted-foreground font-semibold tabular-nums">
                      Fecha: {formatDateDMY(rep.date)}
                    </div>
                    <div
                      className="report-content text-foreground"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeReportHtml(rep.contentHtml),
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : null}

            <div className="border-border text-muted-foreground flex items-center justify-between border-t pt-2.5 text-xs tabular-nums">
              <div>
                <strong className="text-foreground">Emitido:</strong>{" "}
                {generatedAtLabel}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
