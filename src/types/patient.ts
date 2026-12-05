import type { PendingAttachment } from "@/types/pending";

export type PatientSide = "A" | "Z";

export interface Patient {
  id: string;
  dni: string;
  firstName: string;
  lastName: string;
  bedNumber: string;
  phone?: string;
  side?: PatientSide;
  attachments?: PendingAttachment[];
}
