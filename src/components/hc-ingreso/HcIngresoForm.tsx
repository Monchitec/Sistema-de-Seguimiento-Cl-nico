"use client";

import { useState } from "react";
import { BedDouble, RotateCcw } from "lucide-react";
import { HcAuxiliaryAndPlanSection } from "@/components/hc-ingreso/HcAuxiliaryAndPlanSection";
import { HcRegionalExamSection } from "@/components/hc-ingreso/HcRegionalExamSection";
import { AvailableBedsModal } from "@/components/pending-list/AvailableBedsModal";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { DateInputDMY } from "@/components/shared/ui/DateInputDMY";
import { SuggestInput } from "@/components/shared/ui/SuggestInput";
import { cn } from "@/lib/cn";
import { calculateAgeYears } from "@/lib/patient";
import type { LatestPatientLabOption } from "@/lib/epicrisisLabs";
import {
  DEFAULT_GENERAL_EXAM_TEXT,
  DEFAULT_HOUSING_TEXT,
  HC_EDUCATION_SUGGESTIONS,
  type HcAdmissionModeOption,
  type HcAnamnesisTypeOption,
  type HcBasalStateOption,
  type HcBioFunctionField,
  type HcBioFunctionStatus,
  type HcCourseOption,
  type HcIngresoRecord,
  type HcLanguageOption,
  type HcMaritalStatusOption,
  type HcOnsetModeOption,
  type HcRaceOption,
  type HcReligionOption,
  type HcSexOption,
  type HcYesNoField,
  type HcYesNoStatus,
} from "@/types/hcIngreso";
import type { LabRecord } from "@/types/lab";
import type { Patient } from "@/types/patient";
import type { PendingTask } from "@/types/pending";

export interface HcIngresoFormProps {
  patient: Patient | null;
  record: HcIngresoRecord;
  labRecords: LabRecord[];
  latestLabOptions: LatestPatientLabOption[];
  patientTasks: PendingTask[];
  onChange: (updater: (prev: HcIngresoRecord) => HcIngresoRecord) => void;
  highlightIdentityFields?: boolean;
  onAddPendingToPatient: (
    patientId: string,
    title: string,
    scheduledDate: string,
  ) => void;
}

const INPUT_CLASS =
  "border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-ring w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none";

const TEXTAREA_CLASS =
  "border-border bg-muted/25 text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-ring w-full rounded-xl border px-3 py-2 text-xs leading-relaxed transition-colors focus-visible:ring-2 focus-visible:outline-none sm:text-sm";

const SELECT_CLASS =
  "border-border bg-card text-foreground focus-visible:border-primary focus-visible:ring-ring w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none";

const SEX_CHOICES: readonly HcSexOption[] = ["MASCULINO", "FEMENINO"];
const RACE_CHOICES: readonly HcRaceOption[] = [
  "MESTIZO",
  "CAUCÁSICO",
  "NEGRO",
  "INDIO",
  "ASIÁTICO",
];
const LANGUAGE_CHOICES: readonly HcLanguageOption[] = [
  "CASTELLANO",
  "QUECHUA",
  "INGLÉS",
  "OTRO",
];
const RELIGION_CHOICES: readonly HcReligionOption[] = [
  "CATÓLICO",
  "EVANGÉLICO",
  "CRISTIANO",
  "TESTIGO DE JEHOVÁ",
  "OTRO",
];
const MARITAL_CHOICES: readonly HcMaritalStatusOption[] = [
  "CASADO",
  "SOLTERO",
  "CONVIVIENTE",
  "VIUDO",
  "SEPARADO",
  "DIVORCIADO",
];
const ADMISSION_MODE_CHOICES: readonly HcAdmissionModeOption[] = [
  "EMERGENCIA",
  "CONSULTA EXTERNA",
  "TRANSFERENCIA DE SERVICIO",
];
const ANAMNESIS_TYPE_CHOICES: readonly HcAnamnesisTypeOption[] = [
  "DIRECTA",
  "INDIRECTA",
  "MIXTA",
];
const ONSET_MODE_CHOICES: readonly HcOnsetModeOption[] = [
  "INSIDIOSO",
  "PROGRESIVO",
  "SÚBITO",
];
const COURSE_CHOICES: readonly HcCourseOption[] = [
  "PROGRESIVO",
  "INSIDIOSO",
  "SÚBITO",
  "ESTACIONARIO",
  "INTERMITENTE",
];
const BASAL_STATE_CHOICES: readonly HcBasalStateOption[] = [
  "INDEPENDIENTE",
  "DEPENDIENTE",
];

const BIO_FUNCTION_ROWS: readonly {
  key: keyof HcIngresoRecord["biologicalFunctions"];
  label: string;
}[] = [
  { key: "appetite", label: "APETITO" },
  { key: "thirst", label: "SED" },
  { key: "urine", label: "ORINA" },
  { key: "stool", label: "DEPOSICIONES" },
  { key: "sleep", label: "SUEÑO" },
  { key: "weight", label: "PESO" },
];

const GENERAL_YESNO_ROWS: readonly {
  key:
    | "alcohol"
    | "tobacco"
    | "illegalDrugs"
    | "recentTravel"
    | "recentImmunizations";
  label: string;
}[] = [
  { key: "alcohol", label: "CONSUMO DE ALCOHOL" },
  { key: "tobacco", label: "TABACO" },
  { key: "illegalDrugs", label: "CONSUMO DE DROGAS ILEGALES" },
  { key: "recentTravel", label: "VIAJES RECIENTES" },
  { key: "recentImmunizations", label: "INMUNIZACIONES RECIENTES" },
];

function YesNoDescriptionRow({
  idPrefix,
  label,
  value,
  placeholder = "Describir si corresponde...",
  onUpdate,
}: {
  idPrefix: string;
  label: string;
  value: HcYesNoField;
  placeholder?: string;
  onUpdate: (next: HcYesNoField) => void;
}) {
  function toggleStatus(target: HcYesNoStatus) {
    onUpdate({
      ...value,
      status: value.status === target ? "" : target,
    });
  }

  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-center sm:gap-2.5">
      <label
        htmlFor={`${idPrefix}-desc`}
        className="text-foreground text-xs font-semibold sm:col-span-4"
      >
        {label}:
      </label>
      <div className="flex items-center gap-1.5 sm:col-span-2">
        {(["NO", "SI"] as const).map((opt) => {
          const active = value.status === opt;
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={active}
              onClick={() => toggleStatus(opt)}
              className={cn(
                "focus-visible:ring-primary flex-1 cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                  : "border-border bg-muted/40 text-muted-foreground hover:text-foreground",
              )}
            >
              {opt === "SI" ? "SÍ" : "NO"}
            </button>
          );
        })}
      </div>
      <div className="sm:col-span-6">
        <input
          id={`${idPrefix}-desc`}
          type="text"
          value={value.description}
          onChange={(event) =>
            onUpdate({ ...value, description: event.target.value })
          }
          placeholder={placeholder}
          className={INPUT_CLASS}
        />
      </div>
    </div>
  );
}

function BioFunctionRow({
  idPrefix,
  label,
  value,
  onUpdate,
}: {
  idPrefix: string;
  label: string;
  value: HcBioFunctionField;
  onUpdate: (next: HcBioFunctionField) => void;
}) {
  function toggleStatus(target: HcBioFunctionStatus) {
    onUpdate({
      ...value,
      status: value.status === target ? "" : target,
    });
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-start gap-3">
        <label
          htmlFor={`${idPrefix}-desc`}
          className="text-foreground w-24 shrink-0 text-xs font-semibold"
        >
          {label}:
        </label>
        <div className="flex w-full items-center gap-1.5 sm:w-64">
          {(["CONSERVADO", "ALTERADO"] as const).map((opt) => {
            const active = value.status === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onClick={() => toggleStatus(opt)}
                className={cn(
                  "focus-visible:ring-primary flex-1 cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                    : "border-border bg-muted/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
      <textarea
        id={`${idPrefix}-desc`}
        rows={2}
        value={value.description}
        onChange={(event) =>
          onUpdate({ ...value, description: event.target.value })
        }
        placeholder="Describir..."
        className={TEXTAREA_CLASS}
      />
    </div>
  );
}

export function HcIngresoForm({
  patient,
  record,
  labRecords,
  latestLabOptions,
  patientTasks,
  onChange,
  highlightIdentityFields = false,
  onAddPendingToPatient,
}: HcIngresoFormProps) {
  const { beds, patients } = usePendingStore();
  const [isBedsModalOpen, setIsBedsModalOpen] = useState(false);

  const hospitalizedPatients = patients.filter(
    (p) => !p.dischargeDate,
  );
  const occupiedBedSet = new Set(
    patients
      .filter(
        (p) => p.status !== "discharged" && (!patient || p.id !== patient.id),
      )
      .map((p) => p.bedNumber.trim().toLowerCase()),
  );
  const availableBeds = beds.filter(
    (b) => !occupiedBedSet.has(b.label.trim().toLowerCase()),
  );

  function updateBioFunction(
    key: keyof HcIngresoRecord["biologicalFunctions"],
    next: HcBioFunctionField,
  ) {
    onChange((prev) => ({
      ...prev,
      biologicalFunctions: {
        ...prev.biologicalFunctions,
        [key]: next,
      },
    }));
  }

  function updateGeneralYesNo(
    key:
      | "alcohol"
      | "tobacco"
      | "illegalDrugs"
      | "recentTravel"
      | "recentImmunizations",
    next: HcYesNoField,
  ) {
    onChange((prev) => ({
      ...prev,
      generalHistory: {
        ...prev.generalHistory,
        [key]: next,
      },
    }));
  }

  function updatePathologicalYesNo(
    key:
      | "congenitalDiseases"
      | "childhoodDiseases"
      | "familyHistory"
      | "drugAllergies"
      | "bloodTransfusions"
      | "tbcContact"
      | "riskBehavior",
    next: HcYesNoField,
  ) {
    onChange((prev) => ({
      ...prev,
      pathologicalHistory: {
        ...prev.pathologicalHistory,
        [key]: next,
      },
    }));
  }

  return (
    <Card className="mx-auto max-w-4xl p-4 sm:p-7">
      {/* Encabezado institucional fiel al documento Word */}
      <div className="space-y-1 text-center">
        <h2 className="text-foreground text-sm font-bold tracking-wide uppercase underline underline-offset-4 sm:text-base">
          {record.hospitalName}
        </h2>
        <p className="text-foreground text-xs font-bold tracking-wide uppercase sm:text-sm">
          {record.serviceName}
        </p>
        <p className="text-primary pt-1 text-base font-extrabold tracking-widest uppercase sm:text-lg">
          HISTORIA CLÍNICA
        </p>
      </div>

      {/* Fecha y hora de confección */}
      <div className="mt-4 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        <span className="text-foreground shrink-0 text-xs font-bold uppercase">
          FECHA Y HORA DE CONFECCIÓN:
        </span>
        <div className="flex items-center gap-2">
          <DateInputDMY
            id="hc-creation-date"
            aria-label="Fecha de confección"
            value={record.creationDate}
            onChange={(val) =>
              onChange((prev) => ({
                ...prev,
                creationDate: val,
              }))
            }
            className="w-40 shrink-0"
          />
          <input
            id="hc-creation-time"
            type="time"
            aria-label="Hora de confección"
            value={record.creationTime}
            onChange={(event) =>
              onChange((prev) => ({
                ...prev,
                creationTime: event.target.value,
              }))
            }
            className={cn(INPUT_CLASS, "!w-32 shrink-0 tabular-nums")}
          />
        </div>
      </div>

      {/* Tabla de identificación de 7 columnas fiel al Word (100% editable) */}
      <div className="border-border mt-3 overflow-x-auto rounded-xl border-2">
        <div className="grid min-w-[680px] grid-cols-7 divide-x">
          <div className="border-border flex flex-col">
            <div className="flex min-h-10 items-center justify-center p-1">
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                aria-label="DNI del paciente"
                value={record.dniNumber}
                onChange={(event) => {
                  const numericDni = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 8);
                  onChange((prev) => ({
                    ...prev,
                    dniNumber: numericDni,
                  }));
                }}
                placeholder="8 dígitos"
                className="text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary w-full rounded px-1 py-1 text-center font-mono text-xs font-bold tabular-nums focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
            <div
              className={cn(
                "border-border bg-muted text-foreground border-t px-1.5 py-1.5 text-center text-[10px] font-bold uppercase",
                highlightIdentityFields &&
                  !record.dniNumber.trim() &&
                  "text-status-alert",
              )}
            >
              DNI
            </div>
          </div>

          <div className="border-border flex flex-col">
            <div className="flex min-h-10 items-center justify-center p-1">
              <input
                id="hc-id-paternal"
                type="text"
                aria-label="Apellido Paterno"
                value={record.paternalLastName}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    paternalLastName: event.target.value,
                  }))
                }
                placeholder="Ap. Paterno"
                className="text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary w-full rounded px-1 py-1 text-center text-xs font-bold uppercase focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
            <div
              className={cn(
                "border-border bg-muted text-foreground border-t px-1.5 py-1.5 text-center text-[10px] font-bold uppercase",
                highlightIdentityFields &&
                  !record.paternalLastName.trim() &&
                  "text-status-alert",
              )}
            >
              APELLIDO PATERNO
            </div>
          </div>

          <div className="border-border flex flex-col">
            <div className="flex min-h-10 items-center justify-center p-1">
              <input
                id="hc-id-maternal"
                type="text"
                aria-label="Apellido Materno"
                value={record.maternalLastName}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    maternalLastName: event.target.value,
                  }))
                }
                placeholder="Ap. Materno"
                className="text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary w-full rounded px-1 py-1 text-center text-xs font-bold uppercase focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
            <div
              className={cn(
                "border-border bg-muted text-foreground border-t px-1.5 py-1.5 text-center text-[10px] font-bold uppercase",
                highlightIdentityFields &&
                  !record.maternalLastName.trim() &&
                  "text-status-alert",
              )}
            >
              APELLIDO MATERNO
            </div>
          </div>

          <div className="border-border flex flex-col">
            <div className="flex min-h-10 items-center justify-center p-1">
              <input
                id="hc-id-firstname"
                type="text"
                aria-label="Nombres"
                value={record.firstName}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    firstName: event.target.value,
                  }))
                }
                placeholder="Nombres"
                className="text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary w-full rounded px-1 py-1 text-center text-xs font-bold uppercase focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
            <div
              className={cn(
                "border-border bg-muted text-foreground border-t px-1.5 py-1.5 text-center text-[10px] font-bold uppercase",
                highlightIdentityFields &&
                  !record.firstName.trim() &&
                  "text-status-alert",
              )}
            >
              NOMBRES
            </div>
          </div>

          <div className="border-border flex flex-col">
            <div className="flex min-h-10 items-center justify-center p-1">
              <input
                type="text"
                aria-label="Número de HCL"
                value={record.hclNumber}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    hclNumber: event.target.value,
                  }))
                }
                placeholder="HCL"
                className="text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary w-full rounded px-1 py-1 text-center font-mono text-xs font-bold tabular-nums focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
            <div className="border-border bg-muted text-foreground border-t px-1.5 py-1.5 text-center text-[10px] font-bold uppercase">
              HCL
            </div>
          </div>

          <div className="border-border flex flex-col">
            <div className="flex min-h-10 items-center justify-center p-1">
              <input
                type="text"
                aria-label="Sección"
                value={record.section}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    section: event.target.value,
                  }))
                }
                placeholder="Sección"
                className="text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary w-full rounded px-1 py-1 text-center text-xs font-bold uppercase focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
            <div className="border-border bg-muted text-foreground border-t px-1.5 py-1.5 text-center text-[10px] font-bold uppercase">
              SECCIÓN
            </div>
          </div>

          <div className="border-border flex flex-col">
            <div className="flex min-h-10 items-center justify-center p-1">
              <button
                type="button"
                onClick={() => setIsBedsModalOpen(true)}
                aria-label="Seleccionar cama"
                className={cn(
                  "hover:bg-muted/60 focus-visible:ring-primary inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded px-1.5 py-1 text-center text-xs font-bold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none",
                  record.bedLabel
                    ? "text-foreground"
                    : "text-muted-foreground/70",
                )}
              >
                <BedDouble className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                <span className="truncate">
                  {record.bedLabel || "Cama"}
                </span>
              </button>
            </div>
            <div className="border-border bg-muted text-foreground border-t px-1.5 py-1.5 text-center text-[10px] font-bold uppercase">
              CAMA
            </div>
          </div>
        </div>
      </div>

      {/* Marco principal de secciones */}
      <div className="border-border mt-4 divide-y overflow-hidden rounded-xl border-2">
        {/* I. ANAMNESIS — DATOS DE FILIACIÓN */}
        <div className="border-border space-y-4 p-4 sm:p-5">
          <div className="space-y-1">
            <h3 className="text-foreground text-xs font-bold tracking-wider uppercase underline underline-offset-4 sm:text-sm">
              I. ANAMNESIS:
            </h3>
            <h4 className="text-primary text-xs font-bold tracking-wide uppercase underline underline-offset-4">
              DATOS DE FILIACIÓN:
            </h4>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* FECHA DE NACIMIENTO (calcula edad para impresión) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="hc-birth-date"
                  className="text-foreground block text-xs font-bold uppercase"
                >
                  FECHA DE NACIMIENTO
                </label>
                {record.age ? (
                  <span className="text-muted-foreground text-[11px] font-semibold tabular-nums">
                    {record.age}
                  </span>
                ) : null}
              </div>
              <DateInputDMY
                id="hc-birth-date"
                aria-label="Fecha de nacimiento"
                value={record.birthDate ?? patient?.birthDate ?? ""}
                onChange={(val) => {
                  const years = calculateAgeYears(val);
                  onChange((prev) => ({
                    ...prev,
                    birthDate: val,
                    age: years !== null ? `${years} años` : "",
                  }));
                }}
              />
            </div>

            {/* SEXO */}
            <div className="space-y-1">
              <span className="text-foreground block text-xs font-bold uppercase">
                SEXO
              </span>
              <div
                role="radiogroup"
                aria-label="Sexo del paciente"
                className="grid grid-cols-2 gap-1.5"
              >
                {SEX_CHOICES.map((opt) => {
                  const active = record.sex === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          sex: prev.sex === opt ? "" : opt,
                        }))
                      }
                      className={cn(
                        "focus-visible:ring-primary cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                          : "border-border bg-muted/40 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RAZA */}
            <div className="space-y-1">
              <label
                htmlFor="hc-race"
                className="text-foreground block text-xs font-bold uppercase"
              >
                RAZA
              </label>
              <select
                id="hc-race"
                value={record.race}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    race: event.target.value as HcRaceOption,
                  }))
                }
                className={SELECT_CLASS}
              >
                <option value="">Seleccionar raza...</option>
                {RACE_CHOICES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* IDIOMA */}
            <div className="space-y-1">
              <label
                htmlFor="hc-language"
                className="text-foreground block text-xs font-bold uppercase"
              >
                IDIOMA
              </label>
              <div className="flex gap-1.5">
                <select
                  id="hc-language"
                  value={record.language}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      language: event.target.value as HcLanguageOption,
                    }))
                  }
                  className={SELECT_CLASS}
                >
                  <option value="">Seleccionar idioma...</option>
                  {LANGUAGE_CHOICES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {record.language === "OTRO" ? (
                  <input
                    type="text"
                    aria-label="Especificar idioma"
                    value={record.languageOther}
                    onChange={(event) =>
                      onChange((prev) => ({
                        ...prev,
                        languageOther: event.target.value,
                      }))
                    }
                    placeholder="Especificar..."
                    className={INPUT_CLASS}
                  />
                ) : null}
              </div>
            </div>

            {/* LUGAR DE NACIMIENTO */}
            <div className="space-y-1">
              <label
                htmlFor="hc-birth-place"
                className="text-foreground block text-xs font-bold uppercase"
              >
                LUGAR DE NACIMIENTO
              </label>
              <input
                id="hc-birth-place"
                type="text"
                value={record.birthPlace}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    birthPlace: event.target.value,
                  }))
                }
                placeholder="Ej. Lima, Cusco..."
                className={INPUT_CLASS}
              />
            </div>

            {/* LUGAR DE PROCEDENCIA */}
            <div className="space-y-1">
              <label
                htmlFor="hc-origin-place"
                className="text-foreground block text-xs font-bold uppercase"
              >
                LUGAR DE PROCEDENCIA
              </label>
              <input
                id="hc-origin-place"
                type="text"
                value={record.originPlace}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    originPlace: event.target.value,
                  }))
                }
                placeholder="Distrito / Ciudad de procedencia"
                className={INPUT_CLASS}
              />
            </div>

            {/* RELIGIÓN */}
            <div className="space-y-1">
              <label
                htmlFor="hc-religion"
                className="text-foreground block text-xs font-bold uppercase"
              >
                RELIGIÓN
              </label>
              <div className="flex gap-1.5">
                <select
                  id="hc-religion"
                  value={record.religion}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      religion: event.target.value as HcReligionOption,
                    }))
                  }
                  className={SELECT_CLASS}
                >
                  <option value="">Seleccionar religión...</option>
                  {RELIGION_CHOICES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {record.religion === "OTRO" ? (
                  <input
                    type="text"
                    aria-label="Especificar religión"
                    value={record.religionOther}
                    onChange={(event) =>
                      onChange((prev) => ({
                        ...prev,
                        religionOther: event.target.value,
                      }))
                    }
                    placeholder="Especificar..."
                    className={INPUT_CLASS}
                  />
                ) : null}
              </div>
            </div>

            {/* ESTADO CIVIL */}
            <div className="space-y-1">
              <label
                htmlFor="hc-marital"
                className="text-foreground block text-xs font-bold uppercase"
              >
                ESTADO CIVIL
              </label>
              <select
                id="hc-marital"
                value={record.maritalStatus}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    maritalStatus: event.target.value as HcMaritalStatusOption,
                  }))
                }
                className={SELECT_CLASS}
              >
                <option value="">Seleccionar estado civil...</option>
                {MARITAL_CHOICES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* GRADO DE INSTRUCCIÓN */}
            <div className="space-y-1">
              <label
                htmlFor="hc-education"
                className="text-foreground block text-xs font-bold uppercase"
              >
                GRADO DE INSTRUCCIÓN
              </label>
              <input
                id="hc-education"
                type="text"
                value={record.educationLevel}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    educationLevel: event.target.value,
                  }))
                }
                placeholder="Ej. Secundaria completa, Superior..."
                className={INPUT_CLASS}
              />
            </div>

            {/* OCUPACIÓN */}
            <div className="space-y-1">
              <label
                htmlFor="hc-occupation"
                className="text-foreground block text-xs font-bold uppercase"
              >
                OCUPACIÓN
              </label>
              <input
                id="hc-occupation"
                type="text"
                value={record.occupation}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    occupation: event.target.value,
                  }))
                }
                placeholder="Ej. Docente, Jubilado..."
                className={INPUT_CLASS}
              />
            </div>

            {/* DIRECCIÓN */}
            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor="hc-address"
                className="text-foreground block text-xs font-bold uppercase"
              >
                DIRECCIÓN
              </label>
              <input
                id="hc-address"
                type="text"
                value={record.address}
                onChange={(event) =>
                  onChange((prev) => ({ ...prev, address: event.target.value }))
                }
                placeholder="Domicilio actual del paciente"
                className={INPUT_CLASS}
              />
            </div>

            {/* FECHA DE INGRESO EMG */}
            <div className="space-y-1">
              <label
                htmlFor="hc-emg-date"
                className="text-foreground block text-xs font-bold uppercase"
              >
                FECHA DE INGRESO EMG
              </label>
              <DateInputDMY
                id="hc-emg-date"
                aria-label="Fecha de ingreso EMG"
                value={record.emgAdmissionDate}
                onChange={(val) =>
                  onChange((prev) => ({
                    ...prev,
                    emgAdmissionDate: val,
                  }))
                }
              />
            </div>

            {/* FECHA DE INGRESO 2BE */}
            <div className="space-y-1">
              <label
                htmlFor="hc-ward-date"
                className="text-foreground block text-xs font-bold uppercase"
              >
                FECHA DE INGRESO 2BE
              </label>
              <DateInputDMY
                id="hc-ward-date"
                aria-label="Fecha de ingreso 2BE"
                value={record.wardAdmissionDate}
                onChange={(val) =>
                  onChange((prev) => ({
                    ...prev,
                    wardAdmissionDate: val,
                  }))
                }
              />
            </div>

            {/* FORMA DE INGRESO */}
            <div className="space-y-1">
              <label
                htmlFor="hc-admission-mode"
                className="text-foreground block text-xs font-bold uppercase"
              >
                FORMA DE INGRESO
              </label>
              <SuggestInput
                id="hc-admission-mode"
                value={
                  (record.admissionMode as string) === "OTRO"
                    ? record.admissionModeDetail
                    : record.admissionMode
                }
                onChange={(val) => {
                  const matched = ADMISSION_MODE_CHOICES.find(
                    (opt) => opt.toLowerCase() === val.trim().toLowerCase(),
                  );
                  onChange((prev) => ({
                    ...prev,
                    admissionMode: matched ?? ("OTRO" as HcAdmissionModeOption),
                    admissionModeDetail: matched ? "" : val,
                  }));
                }}
                suggestions={ADMISSION_MODE_CHOICES}
                customOptionLabel="Escribir..."
                placeholder="Seleccionar forma de ingreso..."
              />
            </div>

            {/* PERSONA RESPONSABLE */}
            <div className="space-y-1">
              <label
                htmlFor="hc-responsible"
                className="text-foreground block text-xs font-bold uppercase"
              >
                PERSONA RESPONSABLE
              </label>
              <input
                id="hc-responsible"
                type="text"
                value={record.responsiblePerson}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    responsiblePerson: event.target.value,
                  }))
                }
                placeholder="Nombre y parentesco"
                className={INPUT_CLASS}
              />
            </div>

            {/* TELÉFONO DE CONTACTO */}
            <div className="space-y-1">
              <label
                htmlFor="hc-contact-phone"
                className="text-foreground block text-xs font-bold uppercase"
              >
                TELÉFONO DE CONTACTO
              </label>
              <input
                id="hc-contact-phone"
                type="text"
                value={record.contactPhone}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    contactPhone: event.target.value,
                  }))
                }
                placeholder="Ej. 999 888 777"
                className={cn(INPUT_CLASS, "tabular-nums")}
              />
            </div>
          </div>
        </div>

        {/* ENFERMEDAD ACTUAL */}
        <div className="border-border space-y-4 p-4 sm:p-5">
          <h4 className="text-primary text-xs font-bold tracking-wide uppercase underline underline-offset-4">
            ENFERMEDAD ACTUAL:
          </h4>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label
                htmlFor="hc-anamnesis-type"
                className="text-foreground block text-xs font-bold uppercase"
              >
                TIPO DE ANAMNESIS
              </label>
              <select
                id="hc-anamnesis-type"
                value={record.anamnesisType}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    anamnesisType: event.target.value as HcAnamnesisTypeOption,
                  }))
                }
                className={SELECT_CLASS}
              >
                <option value="">Seleccionar...</option>
                {ANAMNESIS_TYPE_CHOICES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="hc-illness-duration"
                className="text-foreground block text-xs font-bold uppercase"
              >
                TIEMPO DE ENFERMEDAD
              </label>
              <input
                id="hc-illness-duration"
                type="text"
                value={record.illnessDuration}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    illnessDuration: event.target.value,
                  }))
                }
                placeholder="Ej. 4 meses / 5 días"
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="hc-onset-mode"
                className="text-foreground block text-xs font-bold uppercase"
              >
                FORMA DE INICIO
              </label>
              <select
                id="hc-onset-mode"
                value={record.onsetMode}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    onsetMode: event.target.value as HcOnsetModeOption,
                  }))
                }
                className={SELECT_CLASS}
              >
                <option value="">Seleccionar...</option>
                {ONSET_MODE_CHOICES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="hc-course"
                className="text-foreground block text-xs font-bold uppercase"
              >
                CURSO
              </label>
              <select
                id="hc-course"
                value={record.course}
                onChange={(event) =>
                  onChange((prev) => ({
                    ...prev,
                    course: event.target.value as HcCourseOption,
                  }))
                }
                className={SELECT_CLASS}
              >
                <option value="">Seleccionar...</option>
                {COURSE_CHOICES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="hc-main-symptoms"
              className="text-foreground block text-xs font-bold uppercase"
            >
              SIGNOS Y SÍNTOMAS PRINCIPALES:
            </label>
            <input
              id="hc-main-symptoms"
              type="text"
              value={record.mainSymptoms}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  mainSymptoms: event.target.value,
                }))
              }
              placeholder="Ej. Disnea, fiebre, dolor torácico..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="hc-story"
              className="text-foreground block text-xs font-bold uppercase"
            >
              RELATO CRONOLÓGICO DEL CUADRO ACTUAL:
            </label>
            <textarea
              id="hc-story"
              rows={5}
              value={record.chronologicalStory}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  chronologicalStory: event.target.value,
                }))
              }
              placeholder="Redacta la cronología clínica del cuadro actual del paciente..."
              className={TEXTAREA_CLASS}
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="hc-anamnesis-expansion"
              className="text-foreground block text-xs font-bold uppercase"
            >
              AMPLIACIÓN DE LA ANAMNESIS:
            </label>
            <textarea
              id="hc-anamnesis-expansion"
              rows={2}
              value={record.anamnesisExpansion}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  anamnesisExpansion: event.target.value,
                }))
              }
              className={TEXTAREA_CLASS}
            />
          </div>
        </div>

        {/* 1.1 FUNCIONES BIOLÓGICAS */}
        <div className="border-border space-y-3 p-4 sm:p-5">
          <h4 className="text-primary text-xs font-bold tracking-wide uppercase underline underline-offset-4">
            1.1 FUNCIONES BIOLÓGICAS
          </h4>
          <div className="space-y-2.5">
            {BIO_FUNCTION_ROWS.map((row) => (
              <BioFunctionRow
                key={row.key}
                idPrefix={`hc-bio-${row.key}`}
                label={row.label}
                value={record.biologicalFunctions[row.key]}
                onUpdate={(next) => updateBioFunction(row.key, next)}
              />
            ))}
          </div>
        </div>

        {/* ANTECEDENTES GENERALES */}
        <div className="border-border space-y-3 p-4 sm:p-5">
          <h4 className="text-primary text-xs font-bold tracking-wide uppercase underline underline-offset-4">
            ANTECEDENTES GENERALES:
          </h4>

          <div className="space-y-2.5">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-center sm:gap-2.5">
              <label
                htmlFor="hc-housing"
                className="text-foreground text-xs font-semibold sm:col-span-4"
              >
                VIVIENDA:
              </label>
              <div className="flex items-center gap-1.5 sm:col-span-8">
                <SuggestInput
                  id="hc-housing"
                  value={record.generalHistory.housing}
                  onChange={(val) =>
                    onChange((prev) => ({
                      ...prev,
                      generalHistory: {
                        ...prev.generalHistory,
                        housing: val,
                      },
                    }))
                  }
                  suggestions={[
                    "MATERIAL NOBLE",
                    "CUENTA CON SERVICIOS BÁSICOS",
                  ]}
                  customOptionLabel="Escribir..."
                  placeholder="Seleccionar vivienda..."
                />
                <button
                  type="button"
                  title="Restaurar texto base de vivienda"
                  aria-label="Restaurar texto base de vivienda"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      generalHistory: {
                        ...prev.generalHistory,
                        housing: DEFAULT_HOUSING_TEXT,
                      },
                    }))
                  }
                  className="text-muted-foreground hover:bg-muted hover:text-foreground shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.85} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-center sm:gap-2.5">
              <label
                htmlFor="hc-diet"
                className="text-foreground text-xs font-semibold sm:col-span-4"
              >
                ALIMENTACIÓN:
              </label>
              <div className="sm:col-span-8">
                <input
                  id="hc-diet"
                  type="text"
                  value={record.generalHistory.diet}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      generalHistory: {
                        ...prev.generalHistory,
                        diet: event.target.value,
                      },
                    }))
                  }
                  placeholder="Describir hábitos alimenticios..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {GENERAL_YESNO_ROWS.map((row) => (
              <YesNoDescriptionRow
                key={row.key}
                idPrefix={`hc-gen-${row.key}`}
                label={row.label}
                value={record.generalHistory[row.key]}
                onUpdate={(next) => updateGeneralYesNo(row.key, next)}
              />
            ))}
          </div>
        </div>

        {/* ANTECEDENTES PATOLÓGICOS */}
        <div className="border-border space-y-3 p-4 sm:p-5">
          <h4 className="text-primary text-xs font-bold tracking-wide uppercase underline underline-offset-4">
            ANTECEDENTES PATOLÓGICOS:
          </h4>

          <div className="space-y-2.5">
            {/* ESTADO BASAL */}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-center sm:gap-2.5">
              <span className="text-foreground text-xs font-semibold sm:col-span-4">
                ESTADO BASAL:
              </span>
              <div
                role="radiogroup"
                aria-label="Estado basal"
                className="grid grid-cols-2 gap-1.5 sm:col-span-8 sm:max-w-xs"
              >
                {BASAL_STATE_CHOICES.map((opt) => {
                  const active = record.pathologicalHistory.basalState === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          pathologicalHistory: {
                            ...prev.pathologicalHistory,
                            basalState:
                              prev.pathologicalHistory.basalState === opt
                                ? ""
                                : opt,
                          },
                        }))
                      }
                      className={cn(
                        "focus-visible:ring-primary cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                          : "border-border bg-muted/40 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <YesNoDescriptionRow
              idPrefix="hc-pat-congenital"
              label="ENFERMEDADES CONGÉNITAS"
              value={record.pathologicalHistory.congenitalDiseases}
              onUpdate={(next) =>
                updatePathologicalYesNo("congenitalDiseases", next)
              }
            />

            <YesNoDescriptionRow
              idPrefix="hc-pat-childhood"
              label="ENFERMEDADES DE LA INFANCIA"
              value={record.pathologicalHistory.childhoodDiseases}
              onUpdate={(next) =>
                updatePathologicalYesNo("childhoodDiseases", next)
              }
            />

            {/* ENFERMEDADES EN LA ADULTEZ */}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-start sm:gap-2.5">
              <label
                htmlFor="hc-pat-adult"
                className="text-foreground pt-1.5 text-xs font-semibold sm:col-span-4"
              >
                ENFERMEDADES EN LA ADULTEZ:
              </label>
              <div className="sm:col-span-8">
                <textarea
                  id="hc-pat-adult"
                  rows={2}
                  value={record.pathologicalHistory.adultDiseases}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      pathologicalHistory: {
                        ...prev.pathologicalHistory,
                        adultDiseases: event.target.value,
                      },
                    }))
                  }
                  placeholder="Ej. HTA no controlada, DM2 con complicaciones tardías..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* CIRUGÍA */}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-start sm:gap-2.5">
              <label
                htmlFor="hc-pat-surgeries"
                className="text-foreground pt-1.5 text-xs font-semibold sm:col-span-4"
              >
                CIRUGÍA:
              </label>
              <div className="sm:col-span-8">
                <textarea
                  id="hc-pat-surgeries"
                  rows={2}
                  value={record.pathologicalHistory.surgeries}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      pathologicalHistory: {
                        ...prev.pathologicalHistory,
                        surgeries: event.target.value,
                      },
                    }))
                  }
                  placeholder="Antecedentes quirúrgicos previos con fechas..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* MEDICACIÓN HABITUAL */}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-start sm:gap-2.5">
              <label
                htmlFor="hc-pat-meds"
                className="text-foreground pt-1.5 text-xs font-semibold sm:col-span-4"
              >
                MEDICACIÓN HABITUAL:
              </label>
              <div className="sm:col-span-8">
                <textarea
                  id="hc-pat-meds"
                  rows={2}
                  value={record.pathologicalHistory.habitualMedication}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      pathologicalHistory: {
                        ...prev.pathologicalHistory,
                        habitualMedication: event.target.value,
                      },
                    }))
                  }
                  placeholder="Ej. Insulina NPH, Metformina 850mg c/8h, Valsartán 80mg c/24h..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <YesNoDescriptionRow
              idPrefix="hc-pat-family"
              label="ANTECEDENTES FAMILIARES"
              value={record.pathologicalHistory.familyHistory}
              onUpdate={(next) =>
                updatePathologicalYesNo("familyHistory", next)
              }
            />

            <YesNoDescriptionRow
              idPrefix="hc-pat-allergies"
              label="ALERGIA A FÁRMACOS (RAMS)"
              value={record.pathologicalHistory.drugAllergies}
              onUpdate={(next) =>
                updatePathologicalYesNo("drugAllergies", next)
              }
            />

            <YesNoDescriptionRow
              idPrefix="hc-pat-transfusions"
              label="TRANSFUSIONES SANGUÍNEAS"
              value={record.pathologicalHistory.bloodTransfusions}
              onUpdate={(next) =>
                updatePathologicalYesNo("bloodTransfusions", next)
              }
            />

            <YesNoDescriptionRow
              idPrefix="hc-pat-tbc"
              label="CONTACTO TBC"
              value={record.pathologicalHistory.tbcContact}
              onUpdate={(next) => updatePathologicalYesNo("tbcContact", next)}
            />

            <YesNoDescriptionRow
              idPrefix="hc-pat-risk"
              label="CONDUCTA DE RIESGO"
              value={record.pathologicalHistory.riskBehavior}
              onUpdate={(next) => updatePathologicalYesNo("riskBehavior", next)}
            />
          </div>
        </div>

        {/* II. EXAMEN FÍSICO */}
        <div className="border-border space-y-5 p-4 sm:p-5">
          <h3 className="text-foreground text-xs font-bold tracking-wider uppercase underline underline-offset-4 sm:text-sm">
            II. EXAMEN FÍSICO:
          </h3>

          {/* II.1. SIGNOS VITALES */}
          <div className="space-y-2.5">
            <h4 className="text-foreground text-xs font-bold tracking-wide uppercase">
              II.1. SIGNOS VITALES:
            </h4>
            <div className="border-border bg-muted/25 grid grid-cols-2 gap-2.5 rounded-xl border p-3 sm:grid-cols-3 lg:grid-cols-6">
              {(
                [
                  { key: "pa", label: "PA", placeholder: "120/80" },
                  { key: "fc", label: "FC", placeholder: "78 lpm" },
                  { key: "fr", label: "FR", placeholder: "18 rpm" },
                  { key: "temp", label: "T°", placeholder: "36.8 °C" },
                  { key: "satO2", label: "SAT O2", placeholder: "98%" },
                  { key: "fio2", label: "FIO2", placeholder: "21%" },
                ] as const
              ).map((vital) => (
                <div key={vital.key} className="space-y-1">
                  <label
                    htmlFor={`hc-vs-${vital.key}`}
                    className="text-primary block text-[11px] font-bold uppercase"
                  >
                    {vital.label}
                  </label>
                  <input
                    id={`hc-vs-${vital.key}`}
                    type="text"
                    value={record.vitalSigns[vital.key]}
                    onChange={(event) =>
                      onChange((prev) => ({
                        ...prev,
                        vitalSigns: {
                          ...prev.vitalSigns,
                          [vital.key]: event.target.value,
                        },
                      }))
                    }
                    placeholder={vital.placeholder}
                    className={cn(INPUT_CLASS, "font-mono tabular-nums")}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* II.2. EXAMEN GENERAL */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-foreground text-xs font-bold tracking-wide uppercase">
                II.2. EXAMEN GENERAL:
              </h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    generalExam: DEFAULT_GENERAL_EXAM_TEXT,
                  }))
                }
                className="h-7 px-2 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>Restaurar base</span>
              </Button>
            </div>
            <textarea
              id="hc-general-exam"
              rows={2}
              value={record.generalExam}
              onChange={(event) =>
                onChange((prev) => ({
                  ...prev,
                  generalExam: event.target.value,
                }))
              }
              placeholder={DEFAULT_GENERAL_EXAM_TEXT}
              className={TEXTAREA_CLASS}
            />
          </div>

          {/* II.3. EXAMEN REGIONAL */}
          <HcRegionalExamSection
            regionalExam={record.regionalExam}
            onChange={onChange}
          />
        </div>

        {/* III. EXÁMENES AUXILIARES, IV. DIAGNÓSTICOS, V. PLAN DE TRABAJO, VI. TRATAMIENTO */}
        <HcAuxiliaryAndPlanSection
          patient={patient}
          record={record}
          labRecords={labRecords}
          latestLabOptions={latestLabOptions}
          patientTasks={patientTasks}
          onChange={onChange}
          onAddPendingToPatient={onAddPendingToPatient}
        />
      </div>

      <AvailableBedsModal
        open={isBedsModalOpen}
        allBeds={beds}
        hospitalizedPatients={hospitalizedPatients}
        onClose={() => setIsBedsModalOpen(false)}
        onSelectBedForNewPatient={(bed) => {
          onChange((prev) => ({
            ...prev,
            bedLabel: bed.label,
          }));
          setIsBedsModalOpen(false);
        }}
      />
    </Card>
  );
}
