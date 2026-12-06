import type { MaritalStatus, Patient, PatientRace } from "@/types/patient";

export type DischargeCondition = "curado" | "aliviado" | "muerto" | "autopsia";

export type EpicrisisRaceCode = "B" | "N" | "I" | "A" | "M";

export interface EpicrisisDiagnosisRow {
  id: string;
  diagnosis: string;
  code: string;
}

export interface EpicrisisOperationRow {
  id: string;
  description: string;
}

export interface EpicrisisRecord {
  patientId: string;
  updatedAt: string;

  // Hoja 1: Historia Clínica
  insuranceNumber: string;
  registrationNumber: string;
  raceCode: EpicrisisRaceCode | "";
  naturalDe: string;
  maritalStatus: MaritalStatus | "";
  address: string;
  dischargeDate: string;
  dischargeTime: string;
  deathDate: string;
  deathTime: string;
  diagnoses: EpicrisisDiagnosisRow[];
  operations: EpicrisisOperationRow[];
  dischargeCondition: DischargeCondition | "";

  // Hoja 2: Epicrisis (S.S. y H.C. se mantienen en blanco para llenado manual)
  epicrisisDischargeDate: string;
  finalDiagnosis: string;
  ciValue: string;
  transferredFrom: string;
  importantHistory: string;
  clinicalHistory: string;
  auxiliaryExams: string;
  evolution: string;
  receivedTreatment: string;
  postDischargeTreatment: string;

  // Pie de Hoja 2 (marcas X opcionales + cierre)
  enfComun: boolean;
  enfProfes: boolean;
  accidTrab: boolean;
  altaSummary: string;
  medicalLeave: string;
  nextAppointment: string;
  transferencia: string;
}

export function mapPatientRaceToEpicrisisCode(
  race?: PatientRace,
): EpicrisisRaceCode | "" {
  switch (race) {
    case "blanco":
      return "B";
    case "negro":
      return "N";
    case "indigena":
      return "I";
    case "asiatico":
      return "A";
    case "mestizo":
      return "M";
    default:
      return "";
  }
}

export function createDefaultEpicrisisRecord(
  patient: Patient,
): EpicrisisRecord {
  return {
    patientId: patient.id,
    updatedAt: "",
    insuranceNumber: "",
    registrationNumber: "",
    raceCode: mapPatientRaceToEpicrisisCode(patient.race),
    naturalDe: "",
    maritalStatus: patient.maritalStatus ?? "",
    address: patient.address ?? "",
    dischargeDate: patient.dischargeDate ?? "",
    dischargeTime: "",
    deathDate: "",
    deathTime: "",
    diagnoses: [{ id: "diag-1", diagnosis: "", code: "" }],
    operations: [],
    dischargeCondition: "",
    epicrisisDischargeDate: patient.dischargeDate ?? "",
    finalDiagnosis: "",
    ciValue: patient.dni ?? "",
    transferredFrom: "",
    importantHistory: "",
    clinicalHistory: "",
    auxiliaryExams: "",
    evolution: "",
    receivedTreatment: "",
    postDischargeTreatment: "",
    enfComun: false,
    enfProfes: false,
    accidTrab: false,
    altaSummary: "",
    medicalLeave: "",
    nextAppointment: "",
    transferencia: "",
  };
}
