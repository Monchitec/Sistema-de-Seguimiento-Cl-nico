"use client";

import { useMemo, useState } from "react";
import { Phone, Printer, Users } from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Modal } from "@/components/shared/ui/Modal";
import { PatientSideBadge } from "@/components/shared/ui/PatientSideBadge";
import { getPatientFullName } from "@/lib/patient";
import {
  buildFamilyOnlyPrintData,
  generateFamilyOnlyPrintableHtml,
  getFamilyStatusLabel,
  printClinicalReportHtml,
} from "@/lib/printReport";
import type { FamilyContactRecord, FamilyFilter } from "@/types/family";
import type { Patient } from "@/types/patient";

export interface FamilyPrintModalProps {
  open: boolean;
  patients: Patient[];
  familyRecords: Record<string, FamilyContactRecord>;
  initialFilter: FamilyFilter;
  generatedAtLabel: string;
  onClose: () => void;
}

const FAMILY_FILTER_OPTIONS: readonly { key: FamilyFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "informed", label: "Solo informados" },
  { key: "not_informed", label: "Solo no informados" },
  { key: "unregistered", label: "Sin registrar" },
];

export function FamilyPrintModal({
  open,
  patients,
  familyRecords,
  initialFilter,
  generatedAtLabel,
  onClose,
}: FamilyPrintModalProps) {
  const [familyFilter, setFamilyFilter] = useState<FamilyFilter>(initialFilter);

  const dataset = useMemo(
    () => buildFamilyOnlyPrintData(patients, familyRecords, familyFilter),
    [patients, familyRecords, familyFilter],
  );

  function handlePrintPdf() {
    const html = generateFamilyOnlyPrintableHtml(
      dataset,
      familyFilter,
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
          <span>Vista Previa · Información Familiar</span>
        </div>
      }
      subtitle="Filtra por estado de comunicación familiar y exporta el reporte en PDF."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-muted-foreground text-xs tabular-nums">
            Se exportarán{" "}
            <strong className="text-foreground">
              {dataset.totals.patients}
            </strong>{" "}
            pacientes ({dataset.totals.informed} informados ·{" "}
            {dataset.totals.notInformed} no informados ·{" "}
            {dataset.totals.unregistered} sin registrar)
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cerrar
            </Button>
            <Button
              size="sm"
              disabled={dataset.rows.length === 0}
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
        {/* Filtro único de Información Familiar */}
        <div className="space-y-3 lg:col-span-3">
          <div className="border-border bg-muted space-y-2.5 rounded-xl border p-3">
            <div className="text-foreground flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
              <Users className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
              <span>Estado Familiar</span>
            </div>

            <div className="flex flex-col gap-1.5">
              {FAMILY_FILTER_OPTIONS.map((item) => {
                const selected = familyFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFamilyFilter(item.key)}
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
          </div>
        </div>

        {/* Vista previa exclusiva de Información Familiar */}
        <div className="lg:col-span-9">
          <div className="border-border bg-card space-y-3 rounded-xl border p-4 shadow-sm sm:p-5">
            <div className="border-primary flex flex-wrap items-start justify-between gap-3 border-b-2 pb-2.5">
              <div>
                <div className="text-primary text-xs font-bold tracking-wider uppercase">
                  SSC · Sistema de Seguimiento Clínico
                </div>
                <h3 className="text-foreground text-base font-extrabold sm:text-lg">
                  Reporte de Información Familiar
                </h3>
              </div>
              <div className="text-muted-foreground text-right text-xs tabular-nums">
                <div>
                  <strong className="text-foreground">Emitido:</strong>{" "}
                  {generatedAtLabel}
                </div>
                <div>{dataset.totals.patients} pacientes en este reporte</div>
              </div>
            </div>

            {dataset.rows.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
                title="Sin registros para este filtro"
                description="Selecciona otro estado familiar para ver pacientes en la vista previa."
              />
            ) : (
              <div className="border-border overflow-x-auto rounded-lg border">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-border bg-muted text-muted-foreground border-b uppercase">
                      <th className="px-2.5 py-2 font-semibold">HCL</th>
                      <th className="px-2.5 py-2 font-semibold">Paciente</th>
                      <th className="px-2.5 py-2 font-semibold">Cama</th>
                      <th className="px-2.5 py-2 font-semibold">Lado</th>
                      <th className="px-2.5 py-2 font-semibold">
                        Estado Familiar
                      </th>
                      <th className="px-2.5 py-2 font-semibold">
                        Nota / Actualización
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-border divide-y">
                    {dataset.rows.map(({ patient, familyRecord }) => {
                      const status = familyRecord?.status ?? "unregistered";
                      const badgeVariant =
                        status === "informed"
                          ? "success"
                          : status === "not_informed"
                            ? "alert"
                            : "neutral";

                      return (
                        <tr key={patient.id} className="align-top">
                          <td className="text-muted-foreground px-2.5 py-2 font-mono whitespace-nowrap tabular-nums">
                            {patient.dni}
                          </td>
                          <td className="px-2.5 py-2">
                            <div className="text-foreground font-semibold">
                              {getPatientFullName(patient)}
                            </div>
                            {patient.phone ? (
                              <div className="text-muted-foreground mt-0.5 inline-flex items-center gap-1 text-[11px] tabular-nums">
                                <Phone
                                  className="h-3 w-3 shrink-0"
                                  strokeWidth={1.75}
                                />
                                <span>{patient.phone}</span>
                              </div>
                            ) : null}
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap">
                            <Badge variant="primary" className="rounded-md">
                              {patient.bedNumber}
                            </Badge>
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap">
                            <PatientSideBadge side={patient.side} />
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap">
                            <Badge variant={badgeVariant}>
                              {getFamilyStatusLabel(status)}
                            </Badge>
                          </td>
                          <td className="px-2.5 py-2">
                            {familyRecord?.note ? (
                              <p className="text-foreground text-xs">
                                {familyRecord.note}
                              </p>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                            {familyRecord?.updatedAt ? (
                              <div className="text-muted-foreground mt-0.5 text-[11px] tabular-nums">
                                {familyRecord.updatedAt}
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
