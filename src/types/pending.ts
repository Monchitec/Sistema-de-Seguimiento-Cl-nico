export type PendingStatus = "pending" | "in_progress" | "completed";

export type PendingFilter = "all" | PendingStatus;

export type RowDensity = "states" | "quick";

export type PendingColumnId =
  "patient" | "dni" | "bed" | "studyCount" | "status" | "actions";

export interface PendingTask {
  id: string;
  patientId: string;
  title: string;
  scheduledDate: string;
  status: PendingStatus;
  pendingConfirmed?: boolean;
  startedAt?: string;
  completedAt?: string;
}
