export type PendingStatus = "pending" | "in_progress" | "completed";

export type PendingFilter = "all" | PendingStatus;

export type RowDensity = "states" | "quick";

export type PendingColumnId =
  | "patient"
  | "dni"
  | "bed"
  | "side"
  | "studyCount"
  | "status"
  | "actions";

export type AttachmentKind = "image" | "pdf";

export interface PendingAttachment {
  id: string;
  name: string;
  mimeType: string;
  kind: AttachmentKind;
  size: number;
  width?: number;
  height?: number;
  compressed: boolean;
  createdAt: string;
  staticUrl?: string;
}

export interface PendingTask {
  id: string;
  patientId: string;
  title: string;
  scheduledDate: string;
  status: PendingStatus;
  pendingConfirmed?: boolean;
  startedAt?: string;
  completedAt?: string;
  attachments?: PendingAttachment[];
  statusNotes?: Partial<Record<PendingStatus, string>>;
}
