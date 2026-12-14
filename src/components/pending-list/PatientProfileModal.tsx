"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Pencil, Plus, Trash2, User } from "lucide-react";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { PatientRaceBadge } from "@/components/shared/ui/PatientRaceBadge";
import { PatientSideBadge } from "@/components/shared/ui/PatientSideBadge";
import { SingleFootIcon } from "@/components/shared/ui/SingleFootIcon";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import {
  calculateAgeYears,
  getMaritalStatusLabel,
  getPatientFullName,
  getRaceInfo,
} from "@/lib/patient";
import {
  createDefaultHcIngresoRecord,
  hasDiabeticFootDiagnosis,
} from "@/types/hcIngreso";
import type { Patient } from "@/types/patient";

export interface PatientProfileModalProps {
  patient: Patient | null;
  onClose: () => void;
  onEditPatient?: (patientId: string) => void;
}

function DataField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div className="border-border bg-muted/40 rounded-xl border px-3 py-2">
      <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
        {label}
      </span>
      <span
        className={
          value
            ? `text-foreground mt-0.5 block text-sm font-medium ${mono ? "font-mono tabular-nums" : ""}`
            : "text-muted-foreground mt-0.5 block text-xs italic"
        }
      >
        {value || "No especificado"}
      </span>
    </div>
  );
}

export function PatientProfileModal({
  patient,
  onClose,
  onEditPatient,
}: PatientProfileModalProps) {
  const { hcIngresoRecords, saveHcIngreso } = usePendingStore();
  const [isEditingDf, setIsEditingDf] = useState(false);
  const [dfText, setDfText] = useState("");

  if (!patient) return null;

  const hcRecord = hcIngresoRecords[patient.id];
  const hasDiabeticFoot = hasDiabeticFootDiagnosis(hcRecord);
  const existingDfDiagnosis = hcRecord?.diagnoses.find((d) =>
    d.diagnosis
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .includes("pie diabetico"),
  );

  function handleAddOrUpdateDiabeticFoot(diagnosisText: string) {
    if (!patient) return;
    const base = hcRecord ?? createDefaultHcIngresoRecord(patient);
    const cleanText = diagnosisText.trim().toUpperCase() || "PIE DIABÉTICO";
    const updatedDiagnoses = existingDfDiagnosis
      ? base.diagnoses.map((d) =>
          d.id === existingDfDiagnosis.id ? { ...d, diagnosis: cleanText } : d,
        )
      : [
          ...base.diagnoses.filter((d) => d.diagnosis.trim() !== ""),
          {
            id: `hc-dx-pd-${Date.now()}`,
            diagnosis: cleanText,
            cie10: "E11.621",
          },
        ];

    saveHcIngreso({
      ...base,
      diagnoses: updatedDiagnoses,
    });
    setIsEditingDf(false);
  }

  function handleRemoveDiabeticFoot() {
    if (!patient || !hcRecord) return;
    const updatedDiagnoses = hcRecord.diagnoses.filter(
      (d) =>
        !d.diagnosis
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .includes("pie diabetico"),
    );
    saveHcIngreso({
      ...hcRecord,
      diagnoses:
        updatedDiagnoses.length > 0
          ? updatedDiagnoses
          : [{ id: `hc-dx-${Date.now()}`, diagnosis: "", cie10: "" }],
    });
    setIsEditingDf(false);
  }

  const fullName = getPatientFullName(patient);
  const age = calculateAgeYears(patient.birthDate);
  const raceInfo = getRaceInfo(patient.race);
  const maritalLabel = getMaritalStatusLabel(patient.maritalStatus);
  const birthValue = patient.birthDate
    ? `${formatDateDMY(patient.birthDate)}${age !== null ? ` (${age} años)` : ""}`
    : null;
  const sexValue =
    patient.sex === "F"
      ? "Femenino (F)"
      : patient.sex === "M"
        ? "Masculino (M)"
        : null;

  return (
    <Modal
      open={Boolean(patient)}
      onClose={onClose}
      size="lg"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <User className="text-primary h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{fullName}</span>
          <Badge variant="primary">{patient.bedNumber}</Badge>
          <PatientSideBadge side={patient.side} />
        </div>
      }
      subtitle={
        <span className="font-mono tabular-nums">DNI {patient.dni}</span>
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          {onEditPatient ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                onEditPatient(patient.id);
              }}
            >
              <Pencil className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Editar datos</span>
            </Button>
          ) : null}
          <Button size="sm" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <DataField label="Nombres" value={patient.firstName} />
        <DataField label="Apellido Paterno" value={patient.paternalLastName} />
        <DataField label="Apellido Materno" value={patient.maternalLastName} />
        <DataField label="DNI" value={patient.dni} mono />
        <DataField
          label="Fecha de Ingreso"
          value={
            patient.admissionDate ? formatDateDMY(patient.admissionDate) : null
          }
          mono
        />
        <DataField label="Fecha de Nacimiento" value={birthValue} mono />
        <DataField label="Sexo" value={sexValue} />
        <div className="border-border bg-muted/40 rounded-xl border px-3 py-2">
          <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
            Raza
          </span>
          {raceInfo ? (
            <div className="mt-0.5 flex items-center gap-2">
              <PatientRaceBadge race={patient.race} />
              <span className="text-foreground text-sm font-medium">
                {raceInfo.label}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground mt-0.5 block text-xs italic">
              No especificado
            </span>
          )}
        </div>
        <DataField label="Ocupación" value={patient.occupation} />
        <DataField label="Estado Civil" value={maritalLabel} />
        <DataField label="Teléfono" value={patient.phone} mono />
        <DataField label="Dirección" value={patient.address} />

        {/* Diagnóstico de Pie Diabético sincronizado con HCL de Ingreso */}
        <div
          className={cn(
            "rounded-xl border px-3.5 py-3 sm:col-span-2",
            hasDiabeticFoot
              ? "border-amber-500/35 bg-amber-500/10"
              : "border-border bg-muted/40",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                  hasDiabeticFoot
                    ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                    : "bg-card border-border text-muted-foreground border",
                )}
              >
                <SingleFootIcon className="h-4 w-4" strokeWidth={2} />
              </span>
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
                  Diagnóstico · HCL de Ingreso
                </span>
                <span className="text-foreground text-xs font-bold">
                  {hasDiabeticFoot
                    ? existingDfDiagnosis?.diagnosis || "PIE DIABÉTICO"
                    : "Sin registro de Pie Diabético"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {hasDiabeticFoot ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDfText(
                        existingDfDiagnosis?.diagnosis || "PIE DIABÉTICO",
                      );
                      setIsEditingDf((prev) => !prev);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Editar</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRemoveDiabeticFoot}
                    className="text-status-alert hover:bg-status-alert-soft hover:text-status-alert"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Quitar</span>
                  </Button>
                </>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleAddOrUpdateDiabeticFoot("PIE DIABÉTICO")}
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Agregar Pie Diabético</span>
                </Button>
              )}

              <Link
                href={`/hc-ingreso?patientId=${encodeURIComponent(patient.id)}`}
                onClick={onClose}
                className="border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors"
                title="Abrir HCL de Ingreso"
              >
                <span>HCL</span>
                <ExternalLink className="h-3 w-3" strokeWidth={1.85} />
              </Link>
            </div>
          </div>

          {isEditingDf ? (
            <div className="mt-2.5 flex items-center gap-2">
              <Input
                type="text"
                value={dfText}
                onChange={(e) => setDfText(e.target.value.toUpperCase())}
                placeholder="Ej. PIE DIABÉTICO INFECTADO WAGNER II"
                className="text-xs uppercase"
              />
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleAddOrUpdateDiabeticFoot(dfText)}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Guardar</span>
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
