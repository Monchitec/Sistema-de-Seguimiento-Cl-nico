export type PatientSide = "A" | "B";

export interface Patient {
  id: string;
  dni: string;
  firstName: string;
  lastName: string;
  bedNumber: string;
  phone?: string;
  side?: PatientSide;
}
