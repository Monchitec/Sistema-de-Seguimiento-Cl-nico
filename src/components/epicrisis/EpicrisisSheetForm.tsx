"use client";

import { useState } from "react";
import { Check, Copy, FlaskConical, PlusCircle } from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import {
  appendLabLineToAuxiliaryExams,
  type LatestPatientLabOption,
} from "@/lib/epicrisisLabs";
import { calculateAgeYears, getPatientFullName } from "@/lib/patient";
import type { EpicrisisRecord } from "@/types/epicrisis";
import type { Patient } from "@/types/patient";

export interface EpicrisisSheetFormProps {
  patient: Patient;
  record: EpicrisisRecord;
  latestLabOptions: LatestPatientLabOption[];
  onChange: (updater: (prev: EpicrisisRecord) => EpicrisisRecord) => void;
}

const DOT_INPUT_CLASS =
  "border-border text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary w-full border-0 border-b border-dotted bg-transparent px-1.5 py-1 text-sm font-medium transition-colors focus-visible:outline-none";

const DOT_TEXTAREA_CLASS =
  "border-border bg-muted/25 text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-ring w-full rounded-xl border border-dashed px-3 py-2 text-sm leading-relaxed transition-colors focus-visible:ring-2 focus-visible:outline-none";

export function EpicrisisSheetForm({
  patient,
  record,
  latestLabOptions,
  onChange,
}: EpicrisisSheetFormProps) {
  const [selectedLabPanelId, setSelectedLabPanelId] = useState("");
  const [lastInsertedLabel, setLastInsertedLabel] = useState("");

  const activeLabOption =
    latestLabOptions.find((opt) => opt.panelId === selectedLabPanelId) ?? null;

  const fullName = getPatientFullName(patient);
  const ageYears = calculateAgeYears(patient.birthDate);
  const ageText = ageYears !== null ? `${ageYears} años` : "—";
  const admissionDateText = formatDateDMY(patient.admissionDate ?? "") || "—";
  const sexLabel =
    patient.sex === "M"
      ? "Masculino (M)"
      : patient.sex === "F"
        ? "Femenino (F)"
        : "—";

  const hasSheet1Diagnoses = record.diagnoses.some((row) =>
    Boolean(row.diagnosis.trim()),
  );

  function handleCopyDiagnosesFromSheet1() {
    const joined = record.diagnoses
      .map((row) => {
        const text = row.diagnosis.trim();
        const code = row.code.trim();
        if (!text) return "";
        return code ? `${text} (${code.toUpperCase()})` : text;
      })
      .filter(Boolean)
      .join("; ");

    if (!joined) return;
    onChange((prev) => ({
      ...prev,
      finalDiagnosis: joined,
    }));
  }

  function handleSelectLabFromCombo(panelId: string) {
    setSelectedLabPanelId(panelId);
    const chosen = latestLabOptions.find((opt) => opt.panelId === panelId);
    if (!chosen) return;
    onChange((prev) => ({
      ...prev,
      auxiliaryExams: appendLabLineToAuxiliaryExams(
        prev.auxiliaryExams,
        chosen.summaryLine,
      ),
    }));
    setLastInsertedLabel(`${chosen.shortTitle} (${chosen.formattedDate})`);
  }

  function handleInsertSelectedLab() {
    if (!activeLabOption) return;
    onChange((prev) => ({
      ...prev,
      auxiliaryExams: appendLabLineToAuxiliaryExams(
        prev.auxiliaryExams,
        activeLabOption.summaryLine,
      ),
    }));
    setLastInsertedLabel(
      `${activeLabOption.shortTitle} (${activeLabOption.formattedDate})`,
    );
  }

  function handleInsertAllLatestLabs() {
    if (latestLabOptions.length === 0) return;
    onChange((prev) => {
      let nextText = prev.auxiliaryExams;
      for (const option of latestLabOptions) {
        nextText = appendLabLineToAuxiliaryExams(nextText, option.summaryLine);
      }
      return {
        ...prev,
        auxiliaryExams: nextText,
      };
    });
    setLastInsertedLabel("Todas las pruebas de última fecha");
  }

  const xCheckFields: readonly {
    key: "enfComun" | "enfProfes" | "accidTrab";
    label: string;
  }[] = [
    { key: "enfComun", label: "ENF. COMUN:" },
    { key: "enfProfes", label: "ENF. PROFES.:" },
    { key: "accidTrab", label: "ACCID. DE TRAB.:" },
  ];

  return (
    <Card className="mx-auto max-w-4xl p-4 sm:p-7">
      {/* Marco principal de Hoja 2 fiel al PDF */}
      <div className="border-border overflow-hidden rounded-xl border-2">
        {/* Cabecera superior: E P I C R I S I S al centro + recuadro S.S. / H.C. a la derecha */}
        <div className="border-border flex flex-col border-b sm:flex-row">
          <div className="flex flex-1 items-center justify-center px-4 py-4">
            <h2 className="border-foreground text-foreground border-b-2 pb-0.5 text-lg font-bold tracking-[0.35em] uppercase sm:text-xl">
              EPICRISIS
            </h2>
          </div>

          <div className="border-border bg-muted/30 flex flex-row justify-around gap-4 border-t px-4 py-2.5 text-xs sm:w-52 sm:flex-col sm:justify-between sm:gap-1.5 sm:border-t-0 sm:border-l">
            <div className="flex items-center justify-between gap-2">
              <span className="text-foreground font-bold">S.S.:</span>
              <span className="text-muted-foreground text-[11px] italic">
                (en blanco · manual)
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-foreground font-bold">H.C.:</span>
              <span className="text-muted-foreground text-[11px] italic">
                (en blanco · manual)
              </span>
            </div>
          </div>
        </div>

        {/* Cuerpo de Hoja 2 en orden exacto de la plantilla */}
        <div className="space-y-4 p-4 sm:p-6">
          {/* Fila 1: Fecha de Ingreso | Fecha de Alta */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="flex items-end gap-2">
              <span className="text-foreground shrink-0 text-xs font-semibold">
                Fecha de Ingreso:
              </span>
              <div className="border-border text-foreground flex-1 border-b border-dotted px-1.5 py-1 text-sm font-semibold tabular-nums">
                {admissionDateText}
              </div>
            </div>

            <div className="flex items-end gap-2">
              <label
                htmlFor="ep-discharge-date"
                className="text-foreground shrink-0 text-xs font-semibold"
              >
                Fecha de Alta:
              </label>
              <input
                id="ep-discharge-date"
                type="date"
                value={record.epicrisisDischargeDate}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    epicrisisDischargeDate: event.target.value,
                  }))
                }
                className={cn(DOT_INPUT_CLASS, "tabular-nums")}
              />
            </div>
          </div>

          {/* Diagnóstico Final */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="ep-final-diagnosis"
                className="text-foreground text-xs font-semibold"
              >
                Diagnóstico Final:
              </label>
              {hasSheet1Diagnoses ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyDiagnosesFromSheet1}
                  className="h-7 px-2 text-xs"
                >
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>Copiar de Hoja 1</span>
                </Button>
              ) : null}
            </div>
            <textarea
              id="ep-final-diagnosis"
              rows={2}
              value={record.finalDiagnosis}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  finalDiagnosis: event.target.value,
                }))
              }
              placeholder="Diagnóstico final de egreso..."
              className={DOT_TEXTAREA_CLASS}
            />
          </div>

          {/* Fila: Nombre | C.I. | C: */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            <div className="flex items-end gap-2 md:col-span-6">
              <span className="text-foreground shrink-0 text-xs font-semibold">
                Nombre:
              </span>
              <div className="border-border text-foreground flex-1 truncate border-b border-dotted px-1.5 py-1 text-sm font-bold">
                {fullName || "—"}
              </div>
            </div>

            <div className="flex items-end gap-2 md:col-span-3">
              <label
                htmlFor="ep-ci"
                className="text-foreground shrink-0 text-xs font-semibold"
              >
                C.I.:
              </label>
              <input
                id="ep-ci"
                type="text"
                value={record.ciValue}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    ciValue: event.target.value,
                  }))
                }
                placeholder="HCL / C.I."
                className={cn(DOT_INPUT_CLASS, "font-mono tabular-nums")}
              />
            </div>

            <div className="flex items-end gap-2 md:col-span-3">
              <span className="text-foreground shrink-0 text-xs font-semibold">
                C:
              </span>
              <div className="border-border text-foreground flex-1 border-b border-dotted px-1.5 py-1 text-sm font-semibold tabular-nums">
                {patient.bedNumber || "—"}
              </div>
            </div>
          </div>

          {/* Fila: Sexo | Edad | Transferido de */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            <div className="flex items-end gap-2 md:col-span-4">
              <span className="text-foreground shrink-0 text-xs font-semibold">
                Sexo:
              </span>
              <div className="border-border text-foreground flex-1 border-b border-dotted px-1.5 py-1 text-sm font-semibold">
                {sexLabel}
              </div>
            </div>

            <div className="flex items-end gap-2 md:col-span-3">
              <span className="text-foreground shrink-0 text-xs font-semibold">
                Edad:
              </span>
              <div className="border-border text-foreground flex-1 border-b border-dotted px-1.5 py-1 text-sm font-semibold tabular-nums">
                {ageText}
              </div>
            </div>

            <div className="flex items-end gap-2 md:col-span-5">
              <label
                htmlFor="ep-transferred-from"
                className="text-foreground shrink-0 text-xs font-semibold"
              >
                Transferido de:
              </label>
              <input
                id="ep-transferred-from"
                type="text"
                value={record.transferredFrom}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    transferredFrom: event.target.value,
                  }))
                }
                placeholder="Opcional"
                className={DOT_INPUT_CLASS}
              />
            </div>
          </div>

          {/* Antecedentes de Importancia */}
          <div className="space-y-1.5 pt-1">
            <label
              htmlFor="ep-important-history"
              className="text-foreground block text-xs font-semibold"
            >
              Antecedentes de Importancia:
            </label>
            <textarea
              id="ep-important-history"
              rows={3}
              maxLength={432}
              value={record.importantHistory}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  importantHistory: event.target.value,
                }))
              }
              placeholder="HTA, DM2, alergias, cirugías previas, medicación habitual..."
              className={DOT_TEXTAREA_CLASS}
            />
            <div className="text-muted-foreground/70 text-right font-mono text-[10px] tabular-nums">
              {record.importantHistory.length}/432
            </div>
          </div>

          {/* Historia Clínica (Síntomas, Signos y/o Problemas principales) */}
          <div className="space-y-1.5">
            <label
              htmlFor="ep-clinical-history"
              className="text-foreground block text-xs font-semibold"
            >
              Historia Clínica (Síntomas, Signos y/o Problemas principales):
            </label>
            <textarea
              id="ep-clinical-history"
              rows={3}
              maxLength={460}
              value={record.clinicalHistory}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  clinicalHistory: event.target.value,
                }))
              }
              placeholder="Motivo de ingreso, tiempo de enfermedad, hallazgos al examen físico..."
              className={DOT_TEXTAREA_CLASS}
            />
            <div className="text-muted-foreground/70 text-right font-mono text-[10px] tabular-nums">
              {record.clinicalHistory.length}/460
            </div>
          </div>

          {/* Exámenes Auxiliares + Combo de pruebas de laboratorio (última fecha) */}
          <div className="border-primary-border bg-primary-soft/30 space-y-2.5 rounded-xl border p-3.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="ep-auxiliary-exams"
                className="text-foreground flex items-center gap-1.5 text-xs font-bold"
              >
                <FlaskConical
                  className="text-primary h-4 w-4 shrink-0"
                  strokeWidth={1.85}
                />
                <span>Exámenes Auxiliares:</span>
              </label>

              {latestLabOptions.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    id="ep-lab-combo"
                    aria-label="Seleccionar prueba de laboratorio de la última fecha"
                    value={selectedLabPanelId}
                    onChange={(event) =>
                      handleSelectLabFromCombo(event.target.value)
                    }
                    className="border-border bg-card text-foreground focus-visible:border-primary focus-visible:ring-ring rounded-xl border px-3 py-1.5 text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <option value="">Cargar prueba (última fecha)...</option>
                    {latestLabOptions.map((opt) => (
                      <option key={opt.panelId} value={opt.panelId}>
                        {opt.panelTitle} · {opt.formattedDate} (
                        {opt.measurementCount})
                      </option>
                    ))}
                  </select>

                  {activeLabOption ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleInsertSelectedLab}
                      className="h-8 px-2.5 text-xs"
                    >
                      <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.85} />
                      <span>Insertar</span>
                    </Button>
                  ) : null}

                  {latestLabOptions.length > 1 ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleInsertAllLatestLabs}
                      className="h-8 px-2.5 text-xs"
                    >
                      <span>Todas</span>
                    </Button>
                  ) : null}
                </div>
              ) : (
                <span className="text-muted-foreground text-[11px]">
                  Sin pruebas registradas en Laboratorio
                </span>
              )}
            </div>

            {lastInsertedLabel ? (
              <div className="border-status-done-border bg-status-done-soft text-status-done-foreground flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium">
                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
                <span className="tabular-nums">
                  Insertado en las líneas: {lastInsertedLabel}
                </span>
              </div>
            ) : null}

            <textarea
              id="ep-auxiliary-exams"
              rows={3}
              maxLength={440}
              value={record.auxiliaryExams}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  auxiliaryExams: event.target.value,
                }))
              }
              placeholder="Al elegir una prueba del combo (ej. Hemograma), sus valores de la última fecha se llenarán aquí..."
              className={DOT_TEXTAREA_CLASS}
            />
            <div className="text-muted-foreground/70 text-right font-mono text-[10px] tabular-nums">
              {record.auxiliaryExams.length}/440
            </div>
          </div>

          {/* Evolución */}
          <div className="space-y-1.5">
            <label
              htmlFor="ep-evolution"
              className="text-foreground block text-xs font-semibold"
            >
              Evolución (Condición de Alta, problemas pendientes de estudio y/o
              RP):
            </label>
            <textarea
              id="ep-evolution"
              rows={3}
              maxLength={400}
              value={record.evolution}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  evolution: event.target.value,
                }))
              }
              placeholder="Evolución intrahospitalaria, respuesta clínica, pendientes de control..."
              className={DOT_TEXTAREA_CLASS}
            />
            <div className="text-muted-foreground/70 text-right font-mono text-[10px] tabular-nums">
              {record.evolution.length}/400
            </div>
          </div>

          {/* Tratamiento Recibido */}
          <div className="space-y-1.5">
            <label
              htmlFor="ep-received-treatment"
              className="text-foreground block text-xs font-semibold"
            >
              Tratamiento Recibido:
            </label>
            <textarea
              id="ep-received-treatment"
              rows={3}
              maxLength={438}
              value={record.receivedTreatment}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  receivedTreatment: event.target.value,
                }))
              }
              placeholder="Antibióticos, hidratación, procedimientos realizados durante la estancia..."
              className={DOT_TEXTAREA_CLASS}
            />
            <div className="text-muted-foreground/70 text-right font-mono text-[10px] tabular-nums">
              {record.receivedTreatment.length}/438
            </div>
          </div>

          {/* Tratamiento Post Alta */}
          <div className="space-y-1.5">
            <label
              htmlFor="ep-post-treatment"
              className="text-foreground block text-xs font-semibold"
            >
              Tratamiento Post Alta (medicamento, dosis, duración):
            </label>
            <textarea
              id="ep-post-treatment"
              rows={3}
              maxLength={368}
              value={record.postDischargeTreatment}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  postDischargeTreatment: event.target.value,
                }))
              }
              placeholder="Medicamento, dosis, frecuencia y días de tratamiento ambulatorio..."
              className={DOT_TEXTAREA_CLASS}
            />
            <div className="text-muted-foreground/70 text-right font-mono text-[10px] tabular-nums">
              {record.postDischargeTreatment.length}/368
            </div>
          </div>

          {/* Bloque inferior fiel a la plantilla */}
          <div className="border-border space-y-3.5 border-t pt-4">
            {/* ENF. COMUN | ENF. PROFES. | ACCID. DE TRAB. (tachar con X, no obligatorio) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {xCheckFields.map((field) => {
                const checked = record[field.key];
                return (
                  <button
                    key={field.key}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        [field.key]: !prev[field.key],
                      }))
                    }
                    className={cn(
                      "focus-visible:ring-primary flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none",
                      checked
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-muted/30 text-foreground hover:bg-card-hover",
                    )}
                  >
                    <span className="text-xs font-bold">{field.label}</span>
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold",
                        checked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground",
                      )}
                    >
                      {checked ? "X" : ""}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* ALTA | DESCANSO MEDICO | PROXIMA CITA */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div className="flex items-end gap-2">
                <label
                  htmlFor="ep-alta-summary"
                  className="text-foreground shrink-0 text-xs font-semibold"
                >
                  ALTA:
                </label>
                <input
                  id="ep-alta-summary"
                  type="text"
                  value={record.altaSummary}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      altaSummary: event.target.value,
                    }))
                  }
                  placeholder="Opcional"
                  className={DOT_INPUT_CLASS}
                />
              </div>

              <div className="flex items-end gap-2">
                <label
                  htmlFor="ep-medical-leave"
                  className="text-foreground shrink-0 text-xs font-semibold"
                >
                  DESCANSO MÉDICO:
                </label>
                <input
                  id="ep-medical-leave"
                  type="text"
                  value={record.medicalLeave}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      medicalLeave: event.target.value,
                    }))
                  }
                  placeholder="Ej. 7 días"
                  className={DOT_INPUT_CLASS}
                />
              </div>

              <div className="flex items-end gap-2">
                <label
                  htmlFor="ep-next-appointment"
                  className="text-foreground shrink-0 text-xs font-semibold"
                >
                  PRÓXIMA CITA:
                </label>
                <input
                  id="ep-next-appointment"
                  type="text"
                  value={record.nextAppointment}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      nextAppointment: event.target.value,
                    }))
                  }
                  placeholder="Opcional"
                  className={DOT_INPUT_CLASS}
                />
              </div>
            </div>

            {/* TRANSFERENCIA */}
            <div className="flex items-end gap-2">
              <label
                htmlFor="ep-transferencia"
                className="text-foreground shrink-0 text-xs font-semibold"
              >
                TRANSFERENCIA:
              </label>
              <input
                id="ep-transferencia"
                type="text"
                value={record.transferencia}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    transferencia: event.target.value,
                  }))
                }
                placeholder="Opcional"
                className={DOT_INPUT_CLASS}
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
