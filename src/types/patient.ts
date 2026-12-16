import type { PendingAttachment } from "@/types/pending";

export type PatientSide = "A" | "Z";

export interface HospitalBed {
  id: string;
  label: string;
  side: PatientSide;
}
export type PatientSex = "F" | "M";
export type PatientRace =
  "blanco" | "negro" | "indigena" | "asiatico" | "mestizo";
export type MaritalStatus = "soltero" | "casado" | "viudo" | "divorciado";

export type PatientStatus = "hospitalized" | "discharged";

export interface Patient {
  id: string;
  dni: string;
  firstName: string;
  paternalLastName: string;
  maternalLastName: string;
  bedNumber: string;
  phone?: string;
  side?: PatientSide;
  status?: PatientStatus;
  admissionDate?: string;
  dischargeDate?: string;
  birthDate?: string;
  race?: PatientRace;
  occupation?: string;
  maritalStatus?: MaritalStatus;
  address?: string;
  sex?: PatientSex;
  drugAllergies?: string;
  admissionNote?: string;
  attachments?: PendingAttachment[];
}
