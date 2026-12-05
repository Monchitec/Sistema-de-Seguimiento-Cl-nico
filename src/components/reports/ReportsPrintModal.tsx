"use client";

import { useMemo, useState } from "react";
import { FileText, Printer } from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { formatDateDMY } from "@/lib/dates";
import {
  buildReportsOnlyPrintData,
  generateReportsOnlyPrintableHtml,
  printClinicalReportHtml,
} from "@/lib/printReport";
import type { ReportsPrintScope } from "@/lib/printReport";
import { sanitizeReportHtml } from "@/lib/sanitizeHtml";
import type { Patient } from "@/types/patient";
import type { ClinicalReport } from "@/types/report";

export interface ReportsPrintModalProps {
  open: boolean;
  patients: Patient[];
  patientsById: Record<string, Patient>;
  reports: ClinicalReport[];
  initialQuery: string;
  generatedAtLabel: string;
  onClose: () => void;
}

const SCOPE_OPTIONS: readonly { key: ReportsPrintScope; label: string }[] = [
  { key: "all", label: "Todos los reportes" },
  { key: "patient", label: "Por paciente" },
  { key: "general", label: "Solo notas generales" },
];

export function ReportsPrintModal({
  open,
  patients,
  patientsById,
  reports,
  initialQuery,
  generatedAtLabel,
  onClose,
}: ReportsPrintModalProps) {
  const [scope, setScope] = useState<ReportsPrintScope>("all");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  const dataset = useMemo(
    () =>
      buildReportsOnlyPrintData(
        reports,
        patientsById,
        scope,
        selectedPatientId,
        searchQuery,
      ),
    [reports, patientsById, scope, selectedPatientId, searchQuery],
  );

  const scopeLabel = useMemo(() => {
    if (scope === "general") return "Solo notas generales";
    if (scope === "patient") {
      if (selectedPatientId && patientsById[selectedPatientId]) {
        const p = patientsById[selectedPatientId];
        return `${p.firstName} ${p.lastName}`;
      }
      return "Por paciente (todos)";
    }
    return "Todos los reportes";
  }, [scope, selectedPatientId, patientsById]);

  function handlePrintPdf() {
    const html = generateReportsOnlyPrintableHtml(
      dataset,
      scopeLabel,
      generatedAtLabel,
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
          <span>Vista Previa · Interacciones y Reportes</span>
        </div>
      }
      subtitle="Filtra directamente las notas clínicas o reportes por paciente antes de imprimir."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-muted-foreground text-xs tabular-nums">
            Se exportarán{" "}
            <strong className="text-foreground">{dataset.items.length}</strong>{" "}
            {dataset.items.length === 1 ? "reporte" : "reportes"}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cerrar
            </Button>
            <Button
              size="sm"
              disabled={dataset.items.length === 0}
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
        {/* Filtro directo de Interacciones y Reportes */}
        <div className="space-y-3 lg:col-span-3">
          <div className="border-border bg-muted space-y-2.5 rounded-xl border p-3">
            <div className="text-foreground flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
              <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
              <span>Alcance del Reporte</span>
            </div>

            <div className="flex flex-col gap-1.5">
              {SCOPE_OPTIONS.map((item) => {
                const selected = scope === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setScope(item.key)}
                    className={
                      selected
                        ? "border-primary bg-primary text-primary-foreground cursor-pointer rounded-lg border px-3 py-1.5 text-left text-xs font-semibold transition-colors"
                        : "border-border bg-card text-foreground hover:bg-card-hover cursor-pointer rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors"
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {scope === "patient" ? (
              <div className="space-y-1 pt-1">
                <label
                  htmlFor="reports-print-patient"
                  className="text-muted-foreground block text-[11px] font-semibold uppercase"
                >
                  Paciente
                </label>
                <select
                  id="reports-print-patient"
                  value={selectedPatientId}
                  onChange={(event) => setSelectedPatientId(event.target.value)}
                  className="border-border bg-card text-foreground focus-visible:border-primary focus-visible:ring-ring w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none"
                >
                  <option value="">Todos los pacientes</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {patient.firstName} {patient.lastName} · {patient.bedNumber}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="space-y-1 pt-1">
              <label
                htmlFor="reports-print-search"
                className="text-muted-foreground block text-[11px] font-semibold uppercase"
              >
                Buscar texto
              </label>
              <Input
                id="reports-print-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Palabra clave o HCL..."
                className="bg-card py-1.5 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Vista previa */}
        <div className="lg:col-span-9">
          <div className="border-border bg-card space-y-3 rounded-xl border p-4 shadow-sm sm:p-5">
            <div className="border-primary flex flex-wrap items-start justify-between gap-3 border-b-2 pb-2.5">
              <div>
                <div className="text-primary text-xs font-bold tracking-wider uppercase">
                  SSC · Sistema de Seguimiento Clínico
                </div>
                <h3 className="text-foreground text-base font-extrabold sm:text-lg">
                  Interacciones y Reportes Médicos
                </h3>
              </div>
              <div className="text-muted-foreground text-right text-xs tabular-nums">
                <div>
                  <strong className="text-foreground">Emitido:</strong>{" "}
                  {generatedAtLabel}
                </div>
                <div>{dataset.items.length} registros en este reporte</div>
              </div>
            </div>

            {dataset.items.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" strokeWidth={1.75} />}
                title="Sin reportes para este filtro"
                description="Ajusta el alcance o texto de búsqueda para ver reportes en la vista previa."
              />
            ) : (
              <div className="space-y-2.5">
                {dataset.items.map(({ report, patient }) => (
                  <div
                    key={report.id}
                    className="border-border bg-muted/50 space-y-1.5 rounded-xl border p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={patient ? "primary" : "neutral"}>
                        {patient
                          ? `${patient.firstName} ${patient.lastName} · ${patient.bedNumber} (HCL ${patient.dni})`
                          : "Nota general del turno"}
                      </Badge>
                      <span className="text-muted-foreground font-semibold tabular-nums">
                        {formatDateDMY(report.date)}
                      </span>
                    </div>
                    <div
                      className="report-content text-foreground"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeReportHtml(report.contentHtml),
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
