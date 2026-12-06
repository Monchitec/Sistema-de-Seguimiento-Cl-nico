"use client";

import { Pencil, User } from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Modal } from "@/components/shared/ui/Modal";
import { PatientRaceBadge } from "@/components/shared/ui/PatientRaceBadge";
import { PatientSideBadge } from "@/components/shared/ui/PatientSideBadge";
import { formatDateDMY } from "@/lib/dates";
import {
  calculateAgeYears,
  getMaritalStatusLabel,
  getPatientFullName,
  getRaceInfo,
} from "@/lib/patient";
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
  if (!patient) return null;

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
        <span className="font-mono tabular-nums">HCL {patient.dni}</span>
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
        <DataField label="HCL" value={patient.dni} mono />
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
      </div>
    </Modal>
  );
}
