"use client";

import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import { calculateAgeYears, RACE_OPTIONS } from "@/lib/patient";
import type {
  DischargeCondition,
  EpicrisisRaceCode,
  EpicrisisRecord,
} from "@/types/epicrisis";
import type { MaritalStatus, Patient } from "@/types/patient";

const MAX_DIAGNOSES = 8;
const MAX_OPERATIONS = 5;
const MAX_DIAGNOSIS_CHARS_PER_LINE = 100;
const MAX_DIAGNOSIS_TOTAL_CHARS = MAX_DIAGNOSES * MAX_DIAGNOSIS_CHARS_PER_LINE;
const MAX_OPERATION_CHARS = 100;

const MARITAL_INITIALS: readonly {
  value: MaritalStatus;
  initial: string;
  label: string;
}[] = [
  { value: "soltero", initial: "S.", label: "Soltero" },
  { value: "casado", initial: "C.", label: "Casado" },
  { value: "viudo", initial: "V.", label: "Viudo" },
  { value: "divorciado", initial: "D.", label: "Divorciado" },
];

const CONDITION_CHOICES: readonly {
  value: DischargeCondition;
  label: string;
}[] = [
  { value: "curado", label: "Curado" },
  { value: "aliviado", label: "Aliviado" },
  { value: "muerto", label: "Muerto" },
  { value: "autopsia", label: "Autopsia" },
];

const LINE_INPUT_CLASS =
  "border-border text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary w-full border-0 border-b bg-transparent px-1.5 py-1 text-sm font-medium transition-colors focus-visible:outline-none";

export interface ClinicalHistoryFormProps {
  patient: Patient;
  record: EpicrisisRecord;
  onChange: (updater: (prev: EpicrisisRecord) => EpicrisisRecord) => void;
}

export function ClinicalHistoryForm({
  patient,
  record,
  onChange,
}: ClinicalHistoryFormProps) {
  const ageYears = calculateAgeYears(patient.birthDate);
  const ageText = ageYears !== null ? `${ageYears} años` : "—";
  const admissionDateText = formatDateDMY(patient.admissionDate ?? "") || "—";

  const diagnosisFullText = record.diagnoses
    .map((row) => row.diagnosis)
    .filter((text, index, arr) => text.length > 0 || index < arr.length - 1)
    .join("\n")
    .replace(/\n+$/, "");

  function handleUpdateDiagnosisText(value: string) {
    const trimmed = value.slice(0, MAX_DIAGNOSIS_TOTAL_CHARS);
    onChange((prev) => ({
      ...prev,
      diagnoses: [{ id: "diag-1", diagnosis: trimmed, code: "" }],
    }));
  }

  function handleAddOperation() {
    if (record.operations.length >= MAX_OPERATIONS) return;
    onChange((prev) => ({
      ...prev,
      operations: [
        ...prev.operations,
        { id: `oper-${Date.now()}-${prev.operations.length}`, description: "" },
      ],
    }));
  }

  function handleUpdateOperation(id: string, value: string) {
    onChange((prev) => ({
      ...prev,
      operations: prev.operations.map((row) =>
        row.id === id ? { ...row, description: value } : row,
      ),
    }));
  }

  function handleRemoveOperation(id: string) {
    onChange((prev) => ({
      ...prev,
      operations: prev.operations.filter((row) => row.id !== id),
    }));
  }

  return (
    <Card className="mx-auto max-w-4xl p-4 sm:p-7">
      {/* Encabezado institucional fiel a la plantilla: Logo a la izquierda, Nº Seguro y Nº Registro a la derecha */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/essalud-logo.png"
            alt="EsSalud"
            className="h-14 w-auto object-contain sm:h-16"
          />
          <span className="text-muted-foreground mt-1 text-[11px] font-medium">
            Seguridad Social para Todos
          </span>
          <span className="text-foreground text-[11px] font-bold tracking-wide uppercase">
            RED ASISTENCIAL ALMENARA
          </span>
        </div>

        <div className="w-full space-y-2.5 sm:max-w-xs sm:pt-1">
          <div className="flex items-end gap-2">
            <label
              htmlFor="hc-insurance-number"
              className="text-foreground w-28 shrink-0 text-xs font-semibold"
            >
              Nº de Seguro
            </label>
            <input
              id="hc-insurance-number"
              type="text"
              value={record.insuranceNumber}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  insuranceNumber: event.target.value,
                }))
              }
              placeholder="Opcional"
              className={cn(LINE_INPUT_CLASS, "tabular-nums")}
            />
          </div>

          <div className="flex items-end gap-2">
            <label
              htmlFor="hc-registration-number"
              className="text-foreground w-28 shrink-0 text-xs font-semibold"
            >
              Nº de Registro
            </label>
            <input
              id="hc-registration-number"
              type="text"
              value={record.registrationNumber}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  registrationNumber: event.target.value,
                }))
              }
              placeholder="Opcional"
              className={cn(LINE_INPUT_CLASS, "tabular-nums")}
            />
          </div>
        </div>
      </div>

      {/* Título central */}
      <h2 className="text-foreground my-4 text-center font-serif text-xl font-bold tracking-wider uppercase sm:my-5 sm:text-2xl">
        HISTORIA CLÍNICA
      </h2>

      {/* Marco principal de la hoja (igual que el recuadro del PDF) */}
      <div className="border-border overflow-hidden rounded-xl border-2">
        {/* Bloque de Filiación */}
        <div className="border-border space-y-4 border-b p-4 sm:p-5">
          {/* Fila 1: Apellido Pat. | Apellido Mat. | Nombres + Sexo M.F. */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="text-center">
                <div className="border-border text-foreground min-h-7 border-b px-1 pb-1 text-sm font-bold">
                  {patient.paternalLastName || "—"}
                </div>
                <span className="text-muted-foreground mt-1 block text-[11px]">
                  Apellido Pat.
                </span>
              </div>
              <div className="text-center">
                <div className="border-border text-foreground min-h-7 border-b px-1 pb-1 text-sm font-bold">
                  {patient.maternalLastName || "—"}
                </div>
                <span className="text-muted-foreground mt-1 block text-[11px]">
                  Apellido Mat.
                </span>
              </div>
              <div className="text-center">
                <div className="border-border text-foreground min-h-7 border-b px-1 pb-1 text-sm font-bold">
                  {patient.firstName || "—"}
                </div>
                <span className="text-muted-foreground mt-1 block text-[11px]">
                  Nombres
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:pb-5">
              <span className="text-muted-foreground text-xs font-semibold">
                Sexo
              </span>
              {(["M", "F"] as const).map((sexCode) => {
                const isSelected = patient.sex === sexCode;
                return (
                  <span
                    key={sexCode}
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold",
                      isSelected
                        ? "border-primary bg-primary-soft text-primary"
                        : "text-muted-foreground border-transparent",
                    )}
                  >
                    {sexCode}.
                  </span>
                );
              })}
            </div>
          </div>

          {/* Fila 2: Edad | Raza B. N. I. A. M. | Natural de */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-end">
            <div className="flex items-end gap-2 md:col-span-3">
              <span className="text-foreground shrink-0 text-xs font-semibold">
                Edad
              </span>
              <div className="border-border text-foreground flex-1 border-b px-1.5 py-1 text-sm font-semibold tabular-nums">
                {ageText}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 md:col-span-5 md:justify-center">
              <span className="text-foreground text-xs font-semibold">
                Raza:
              </span>
              <div
                role="radiogroup"
                aria-label="Seleccionar raza"
                className="flex items-center gap-1"
              >
                {RACE_OPTIONS.map((option) => {
                  const code = option.initial as EpicrisisRaceCode;
                  const active = record.raceCode === code;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      title={option.label}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          raceCode: prev.raceCode === code ? "" : code,
                        }))
                      }
                      className={cn(
                        "focus-visible:ring-primary inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-full border px-1.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                        active
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {option.initial}.
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-end gap-2 md:col-span-4">
              <label
                htmlFor="hc-natural-de"
                className="text-foreground shrink-0 text-xs font-semibold"
              >
                Natural de:
              </label>
              <input
                id="hc-natural-de"
                type="text"
                value={record.naturalDe}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    naturalDe: event.target.value,
                  }))
                }
                placeholder="Opcional"
                className={LINE_INPUT_CLASS}
              />
            </div>
          </div>

          {/* Fila 3: Estado Civil S. C. V. D. | Ocupación */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-end">
            <div className="flex flex-wrap items-center gap-1.5 md:col-span-6">
              <span className="text-foreground text-xs font-semibold">
                Estado Civil:
              </span>
              <div
                role="radiogroup"
                aria-label="Estado civil (no obligatorio)"
                className="flex items-center gap-1"
              >
                {MARITAL_INITIALS.map((item) => {
                  const active = record.maritalStatus === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      title={`${item.label} (opcional)`}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          maritalStatus:
                            prev.maritalStatus === item.value ? "" : item.value,
                        }))
                      }
                      className={cn(
                        "focus-visible:ring-primary inline-flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-full border px-1.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                        active
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.initial}
                    </button>
                  );
                })}
              </div>
              <span className="text-muted-foreground text-[11px]">
                (Opcional)
              </span>
            </div>

            <div className="flex items-end gap-2 md:col-span-6">
              <span className="text-foreground shrink-0 text-xs font-semibold">
                Ocupación
              </span>
              <div className="border-border text-foreground flex-1 truncate border-b px-1.5 py-1 text-sm font-semibold">
                {patient.occupation || "—"}
              </div>
            </div>
          </div>

          {/* Fila 4: Dirección */}
          <div className="flex items-end gap-2 md:max-w-xl">
            <label
              htmlFor="hc-address"
              className="text-foreground shrink-0 text-xs font-semibold"
            >
              Dirección:
            </label>
            <input
              id="hc-address"
              type="text"
              value={record.address}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  address: event.target.value,
                }))
              }
              placeholder="No obligatorio"
              className={LINE_INPUT_CLASS}
            />
          </div>

          {/* Fila 5: Fecha de Ingreso */}
          <div className="flex items-end gap-2 md:max-w-md">
            <span className="text-foreground shrink-0 text-xs font-semibold">
              Fecha de Ingreso:
            </span>
            <div className="border-border text-foreground flex-1 border-b px-1.5 py-1 text-sm font-semibold tabular-nums">
              {admissionDateText}
            </div>
          </div>

          {/* Fila 6: Alta y Defunción (separados manualmente) */}
          <div className="grid grid-cols-1 gap-3.5 pt-1 md:grid-cols-2">
            <div className="flex flex-wrap items-end gap-2">
              <label
                htmlFor="hc-discharge-date"
                className="text-foreground shrink-0 text-xs font-semibold"
              >
                Alta:
              </label>
              <input
                id="hc-discharge-date"
                type="date"
                value={record.dischargeDate}
                onChange={(event) => {
                  const nextDate = event.target.value;
                  onChange((prev) => ({
                    ...prev,
                    dischargeDate: nextDate,
                    epicrisisDischargeDate:
                      !prev.epicrisisDischargeDate ||
                      prev.epicrisisDischargeDate === prev.dischargeDate
                        ? nextDate
                        : prev.epicrisisDischargeDate,
                  }));
                }}
                className={cn(LINE_INPUT_CLASS, "min-w-32 flex-1 tabular-nums")}
              />
              <input
                id="hc-discharge-time"
                type="time"
                aria-label="Hora de alta (opcional)"
                value={record.dischargeTime}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    dischargeTime: event.target.value,
                  }))
                }
                className={cn(LINE_INPUT_CLASS, "w-28 tabular-nums")}
              />
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <label
                htmlFor="hc-death-date"
                className="text-foreground shrink-0 text-xs font-semibold"
              >
                Defunción:
              </label>
              <input
                id="hc-death-date"
                type="date"
                value={record.deathDate}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    deathDate: event.target.value,
                  }))
                }
                className={cn(LINE_INPUT_CLASS, "min-w-32 flex-1 tabular-nums")}
              />
              <input
                id="hc-death-time"
                type="time"
                aria-label="Hora de defunción (opcional)"
                value={record.deathTime}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    deathTime: event.target.value,
                  }))
                }
                className={cn(LINE_INPUT_CLASS, "w-28 tabular-nums")}
              />
            </div>
          </div>
        </div>

        {/* Tabla DIAGNÓSTICO | Clave: CIE-10 */}
        <div className="border-border border-b">
          <div className="border-border bg-muted/50 flex items-center justify-between gap-2 border-b px-4 py-2 text-xs font-bold tracking-wider uppercase">
            <div className="flex items-center gap-2">
              <span className="text-foreground">DIAGNÓSTICO</span>
              <span className="text-muted-foreground/80 font-mono text-[11px] font-normal normal-case tabular-nums">
                {diagnosisFullText.length}/{MAX_DIAGNOSIS_TOTAL_CHARS}
              </span>
            </div>
            <span className="text-muted-foreground font-mono">
              Clave: CIE-10
            </span>
          </div>

          <div className="px-4 py-2">
            <textarea
              rows={MAX_DIAGNOSES}
              maxLength={MAX_DIAGNOSIS_TOTAL_CHARS}
              value={diagnosisFullText}
              onChange={(event) => handleUpdateDiagnosisText(event.target.value)}
              placeholder="Escribe los diagnósticos (salto de línea automático)..."
              aria-label="Diagnósticos"
              className="text-foreground placeholder:text-muted-foreground/60 w-full resize-none bg-transparent text-sm leading-7 focus:outline-none"
            />
          </div>
        </div>

        {/* Tabla OPERACIONES (No obligatorio) */}
        <div className="border-border border-b">
          <div className="border-border bg-muted/50 flex items-center justify-between gap-2 border-b px-4 py-2">
            <div className="flex items-center gap-2">
              <span className="text-foreground text-xs font-bold tracking-wider uppercase">
                OPERACIONES
              </span>
              <Badge variant="neutral">No obligatorio</Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              disabled={record.operations.length >= MAX_OPERATIONS}
              onClick={handleAddOperation}
              className="h-7 px-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Agregar</span>
            </Button>
          </div>

          {record.operations.length === 0 ? (
            <div className="text-muted-foreground px-4 py-3 text-center text-xs">
              Sin operaciones registradas (opcional).
            </div>
          ) : (
            <div className="divide-border divide-y">
              {record.operations.map((row, index) => (
                <div
                  key={row.id}
                  className="flex items-center gap-2 px-4 py-1.5"
                >
                  <input
                    type="text"
                    maxLength={MAX_OPERATION_CHARS}
                    value={row.description}
                    onChange={(event) =>
                      handleUpdateOperation(row.id, event.target.value)
                    }
                    placeholder={`Operación ${index + 1}`}
                    aria-label={`Operación ${index + 1}`}
                    className="text-foreground placeholder:text-muted-foreground/60 flex-1 bg-transparent py-1 text-sm focus:outline-none"
                  />
                  <span className="text-muted-foreground/70 shrink-0 text-[10px] tabular-nums">
                    {row.description.length}/{MAX_OPERATION_CHARS}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveOperation(row.id)}
                    aria-label={`Eliminar operación ${index + 1}`}
                    className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary cursor-pointer rounded-lg p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pie dentro del marco: Curado / Aliviado / Muerto / Autopsia + Firma */}
        <div className="flex flex-col justify-between gap-6 p-4 sm:flex-row sm:items-end sm:p-5">
          <div
            role="radiogroup"
            aria-label="Condición al egreso"
            className="flex flex-wrap items-center gap-2"
          >
            {CONDITION_CHOICES.map((item) => {
              const active = record.dischargeCondition === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      dischargeCondition:
                        prev.dischargeCondition === item.value
                          ? ""
                          : item.value,
                    }))
                  }
                  className={cn(
                    "focus-visible:ring-primary cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                    active
                      ? "border-primary bg-primary-soft text-primary font-bold"
                      : "border-border bg-muted/40 text-foreground hover:bg-card-hover",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="text-muted-foreground w-full text-center text-xs sm:w-56">
            <div className="border-border border-t border-dotted pt-1.5">
              Firma del Médico Tratante
            </div>
          </div>
        </div>
      </div>

      <div className="text-muted-foreground mt-2 text-[11px] tabular-nums">
        Cod. 50020646
      </div>
    </Card>
  );
}
