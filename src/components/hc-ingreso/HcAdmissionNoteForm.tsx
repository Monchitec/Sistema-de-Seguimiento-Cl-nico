"use client";

import { useState } from "react";
import { Check, FileDown, Printer, RefreshCw } from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { cn } from "@/lib/cn";
import {
  buildAdmissionNoteFromHc,
  type HcAdmissionNoteData,
  type HcIngresoRecord,
} from "@/types/hcIngreso";

export interface HcAdmissionNoteFormProps {
  record: HcIngresoRecord;
  onChange: (updater: (prev: HcIngresoRecord) => HcIngresoRecord) => void;
  onExportWord?: () => void;
  onOpenPreview?: () => void;
  isExportingWord?: boolean;
}

const INPUT_CLASS =
  "border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-ring w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none";

const TEXTAREA_CLASS =
  "border-border bg-muted/25 text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-ring w-full rounded-xl border px-3 py-2 text-xs leading-relaxed transition-colors focus-visible:ring-2 focus-visible:outline-none sm:text-sm";

export function HcAdmissionNoteForm({
  record,
  onChange,
  onExportWord,
  onOpenPreview,
  isExportingWord = false,
}: HcAdmissionNoteFormProps) {
  const [syncedJustNow, setSyncedJustNow] = useState(false);
  const note = record.admissionNote;

  function updateNote<K extends keyof HcAdmissionNoteData>(
    field: K,
    value: HcAdmissionNoteData[K],
  ) {
    onChange((prev) => ({
      ...prev,
      admissionNote: {
        ...prev.admissionNote,
        [field]: value,
      },
    }));
  }

  function handleSyncFromHc() {
    onChange((prev) => ({
      ...prev,
      admissionNote: buildAdmissionNoteFromHc(prev),
    }));
    setSyncedJustNow(true);
  }

  return (
    <Card className="mx-auto max-w-4xl p-4 sm:p-7">
      {/* Banner superior para jalar automáticamente los datos de Hoja 1 */}
      <div className="border-primary-border bg-primary-soft/35 mb-5 flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-foreground text-sm font-bold">
            Nota de Ingreso (Resumen de Hospitalización)
          </h2>
          <p className="text-muted-foreground text-xs">
            Pulsa &ldquo;Jalar datos de HC de Ingreso&rdquo; para sincronizar
            antecedentes, relato, examen físico, exámenes auxiliares,
            diagnósticos, plan y RP desde la Hoja 1. Todos los campos siguen
            siendo editables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="primary"
            size="sm"
            onClick={handleSyncFromHc}
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Jalar datos de HCL</span>
          </Button>
          {onExportWord ? (
            <Button
              variant="outline"
              size="sm"
              disabled={isExportingWord}
              onClick={onExportWord}
            >
              <FileDown className="h-3.5 w-3.5" strokeWidth={2} />
              <span>{isExportingWord ? "Exportando..." : "Word (.docx)"}</span>
            </Button>
          ) : null}
          {onOpenPreview ? (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenPreview}
            >
              <Printer className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Imprimir</span>
            </Button>
          ) : null}
        </div>
      </div>

      {syncedJustNow ? (
        <div className="border-status-done-border bg-status-done-soft text-status-done-foreground mb-4 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium">
          <span className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
            <span>
              Datos sincronizados desde Hoja 1 (HC de Ingreso). Puedes ajustar o
              ampliar cualquier campo libremente.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSyncedJustNow(false)}
            className="cursor-pointer text-[11px] font-semibold underline"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      <div className="border-border space-y-4 rounded-xl border-2 p-4 sm:p-6">
        {/* Encabezado servicio/cama + médicos */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label
              htmlFor="ni-header"
              className="text-foreground block text-xs font-bold uppercase"
            >
              SERVICIO / SECCIÓN / CAMA
            </label>
            <input
              id="ni-header"
              type="text"
              value={note.headerLine}
              onChange={(event) => updateNote("headerLine", event.target.value)}
              placeholder="Ej. MED INT 5 - 2BE - INTERMED CAMA 675"
              className={cn(INPUT_CLASS, "font-bold uppercase")}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="ni-physicians"
              className="text-foreground block text-xs font-bold uppercase"
            >
              MÉDICO RESIDENTE / TRATANTE
            </label>
            <input
              id="ni-physicians"
              type="text"
              value={note.physiciansLine}
              onChange={(event) =>
                updateNote("physiciansLine", event.target.value)
              }
              placeholder="Ej. MR1. ... / DR. ..."
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Antecedentes y datos rápidos */}
        <div className="border-border space-y-3 border-t pt-4">
          <div className="space-y-1">
            <label
              htmlFor="ni-med-history"
              className="text-foreground block text-xs font-bold uppercase"
            >
              ANTECEDENTES MÉDICOS:
            </label>
            <textarea
              id="ni-med-history"
              rows={2}
              value={note.medicalHistory}
              onChange={(event) =>
                updateNote("medicalHistory", event.target.value)
              }
              placeholder="HTA, DM2, ICC..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="ni-surg-history"
              className="text-foreground block text-xs font-bold uppercase"
            >
              ANTECEDENTES QUIRÚRGICOS:
            </label>
            <textarea
              id="ni-surg-history"
              rows={2}
              value={note.surgicalHistory}
              onChange={(event) =>
                updateNote("surgicalHistory", event.target.value)
              }
              placeholder="Cirugías previas y fechas..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="ni-hab-meds"
              className="text-foreground block text-xs font-bold uppercase"
            >
              MED. HABITUAL:
            </label>
            <textarea
              id="ni-hab-meds"
              rows={2}
              value={note.habitualMedication}
              onChange={(event) =>
                updateNote("habitualMedication", event.target.value)
              }
              placeholder="Medicación habitual del paciente..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <label
                htmlFor="ni-rams"
                className="text-foreground block text-xs font-bold uppercase"
              >
                RAMS:
              </label>
              <input
                id="ni-rams"
                type="text"
                value={note.rams}
                onChange={(event) => updateNote("rams", event.target.value)}
                placeholder="NIEGA"
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ni-fie"
                className="text-foreground block text-xs font-bold uppercase"
              >
                FIE:
              </label>
              <input
                id="ni-fie"
                type="text"
                value={note.fie}
                onChange={(event) => updateNote("fie", event.target.value)}
                placeholder="DD/MM"
                className={cn(INPUT_CLASS, "tabular-nums")}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ni-fi2be"
                className="text-foreground block text-xs font-bold uppercase"
              >
                FI2BE:
              </label>
              <input
                id="ni-fi2be"
                type="text"
                value={note.fi2be}
                onChange={(event) => updateNote("fi2be", event.target.value)}
                placeholder="DD/MM"
                className={cn(INPUT_CLASS, "tabular-nums")}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ni-te"
                className="text-foreground block text-xs font-bold uppercase"
              >
                TIEMPO DE ENFERMEDAD:
              </label>
              <input
                id="ni-te"
                type="text"
                value={note.te}
                onChange={(event) => updateNote("te", event.target.value)}
                placeholder="Ej. 4 MESES"
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ni-course"
                className="text-foreground block text-xs font-bold uppercase"
              >
                CURSO:
              </label>
              <input
                id="ni-course"
                type="text"
                value={note.course}
                onChange={(event) => updateNote("course", event.target.value)}
                placeholder="PROGRESIVO"
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Relato */}
        <div className="border-border space-y-1.5 border-t pt-4">
          <label
            htmlFor="ni-story"
            className="text-foreground block text-xs font-bold uppercase"
          >
            RELATO:
          </label>
          <textarea
            id="ni-story"
            rows={6}
            value={note.story}
            onChange={(event) => updateNote("story", event.target.value)}
            placeholder="Relato clínico resumido de ingreso..."
            className={TEXTAREA_CLASS}
          />
        </div>

        {/* Examen Físico compacto */}
        <div className="border-border space-y-1.5 border-t pt-4">
          <label
            htmlFor="ni-physical-exam"
            className="text-foreground block text-xs font-bold uppercase"
          >
            EXAMEN FÍSICO (SNC, TyP, ABD, SGU, PyM, DIU/DEP/HGT):
          </label>
          <textarea
            id="ni-physical-exam"
            rows={6}
            value={note.physicalExamSummary}
            onChange={(event) =>
              updateNote("physicalExamSummary", event.target.value)
            }
            placeholder="AREG, AMEN, AREH, VENT ESP&#10;SNC: ...&#10;TYP: ...&#10;ABD: ...&#10;SGU: ...&#10;PYM: ...&#10;DIU / DEP / HGT: ..."
            className={TEXTAREA_CLASS}
          />
        </div>

        {/* Exámenes Auxiliares */}
        <div className="border-border space-y-1.5 border-t pt-4">
          <label
            htmlFor="ni-aux-exams"
            className="text-foreground block text-xs font-bold uppercase"
          >
            EXÁMENES AUXILIARES:
          </label>
          <textarea
            id="ni-aux-exams"
            rows={6}
            value={note.auxiliaryExamsSummary}
            onChange={(event) =>
              updateNote("auxiliaryExamsSummary", event.target.value)
            }
            placeholder="HEMOGRAMA, RFA, BIOQUÍMICO, PERFIL HEPÁTICO, IMÁGENES..."
            className={cn(TEXTAREA_CLASS, "font-mono text-xs")}
          />
        </div>

        {/* Diagnósticos */}
        <div className="border-border space-y-2 border-t pt-4">
          <input
            type="text"
            aria-label="Encabezado de diagnósticos"
            value={note.diagnosesHeader}
            onChange={(event) =>
              updateNote("diagnosesHeader", event.target.value)
            }
            placeholder="PACIENTE ... CON LOS DX:"
            className={cn(INPUT_CLASS, "font-bold uppercase")}
          />
          <textarea
            id="ni-diagnoses"
            rows={4}
            value={note.diagnosesSummary}
            onChange={(event) =>
              updateNote("diagnosesSummary", event.target.value)
            }
            placeholder="1. Diagnóstico principal&#10;2. Diagnóstico secundario..."
            className={TEXTAREA_CLASS}
          />
        </div>

        {/* Plan */}
        <div className="border-border space-y-1.5 border-t pt-4">
          <label
            htmlFor="ni-plan"
            className="text-foreground block text-xs font-bold uppercase"
          >
            PLAN:
          </label>
          <textarea
            id="ni-plan"
            rows={4}
            value={note.planSummary}
            onChange={(event) => updateNote("planSummary", event.target.value)}
            placeholder="Pendientes, interconsultas, controles..."
            className={TEXTAREA_CLASS}
          />
        </div>

        {/* RP */}
        <div className="border-border space-y-1.5 border-t pt-4">
          <label
            htmlFor="ni-rp"
            className="text-foreground block text-xs font-bold uppercase"
          >
            RP.:
          </label>
          <textarea
            id="ni-rp"
            rows={6}
            value={note.rpSummary}
            onChange={(event) => updateNote("rpSummary", event.target.value)}
            placeholder="DIETA...&#10;MEDICAMENTOS...&#10;HGT / CFV + OSA..."
            className={TEXTAREA_CLASS}
          />
        </div>
      </div>
    </Card>
  );
}
