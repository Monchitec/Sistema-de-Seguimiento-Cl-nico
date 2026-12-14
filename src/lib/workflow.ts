import { getPatientFullName } from "@/lib/patient";
import type { Patient } from "@/types/patient";
import type {
  PendingFilter,
  PendingStatus,
  PendingTask,
} from "@/types/pending";

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isSamePendingTitle(a: string, b: string): boolean {
  const normA = normalizeSearchText(a);
  const normB = normalizeSearchText(b);
  return Boolean(normA) && normA === normB;
}

export function matchesPatientQuery(
  patient: Patient,
  rawQuery: string,
): boolean {
  const query = normalizeSearchText(rawQuery);
  if (!query) return true;
  const searchable = normalizeSearchText(
    `${patient.dni} ${getPatientFullName(patient)} ${patient.bedNumber} ${patient.phone ?? ""} ${patient.occupation ?? ""}`,
  );
  return searchable.includes(query);
}

export function isPendingStepChecked(task: PendingTask): boolean {
  return task.status !== "pending" || Boolean(task.pendingConfirmed);
}

export function isInProgressStepEnabled(task: PendingTask): boolean {
  return isPendingStepChecked(task);
}

export function isInProgressStepChecked(task: PendingTask): boolean {
  return task.status === "in_progress" || task.status === "completed";
}

export function isCompletedStepEnabled(task: PendingTask): boolean {
  return isInProgressStepChecked(task);
}

export function isCompletedStepChecked(task: PendingTask): boolean {
  return task.status === "completed";
}

export function togglePendingStep(task: PendingTask): PendingTask {
  if (!isPendingStepChecked(task)) {
    return {
      ...task,
      status: "pending",
      pendingConfirmed: true,
      startedAt: undefined,
      completedAt: undefined,
    };
  }
  return {
    ...task,
    status: "pending",
    pendingConfirmed: false,
    startedAt: undefined,
    completedAt: undefined,
  };
}

export function toggleInProgressStep(
  task: PendingTask,
  nowIso: string,
): PendingTask {
  if (!isInProgressStepEnabled(task)) {
    return task;
  }
  if (task.status === "pending") {
    return {
      ...task,
      status: "in_progress",
      pendingConfirmed: true,
      startedAt: nowIso,
      completedAt: undefined,
    };
  }
  return {
    ...task,
    status: "pending",
    pendingConfirmed: true,
    startedAt: undefined,
    completedAt: undefined,
  };
}

export function toggleCompletedStep(
  task: PendingTask,
  nowIso: string,
): PendingTask {
  if (!isCompletedStepEnabled(task)) {
    return task;
  }
  if (task.status === "in_progress") {
    return {
      ...task,
      status: "completed",
      pendingConfirmed: true,
      completedAt: nowIso,
    };
  }
  return {
    ...task,
    status: "in_progress",
    pendingConfirmed: true,
    completedAt: undefined,
  };
}

export function getPendingStatusLabel(status: PendingStatus): string {
  switch (status) {
    case "pending":
      return "Pendiente";
    case "in_progress":
      return "En proceso";
    case "completed":
      return "Finalizado";
  }
}

export interface PendingStatusCounts {
  all: number;
  pending: number;
  in_progress: number;
  completed: number;
}

export function countPendingStatuses(
  tasks: readonly PendingTask[],
): PendingStatusCounts {
  let pending = 0;
  let inProgress = 0;
  let completed = 0;

  for (const task of tasks) {
    if (task.status === "pending") pending += 1;
    else if (task.status === "in_progress") inProgress += 1;
    else completed += 1;
  }

  return {
    all: tasks.length,
    pending,
    in_progress: inProgress,
    completed,
  };
}

export function filterTasksByStatus(
  tasks: readonly PendingTask[],
  filter: PendingFilter,
): PendingTask[] {
  if (filter === "all") return [...tasks];
  return tasks.filter((task) => task.status === filter);
}
