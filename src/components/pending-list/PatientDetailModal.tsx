"use client";

import { useMemo, useState } from "react";
import { ClipboardCheck, Phone, Plus, Search, X } from "lucide-react";
import { WorkflowStepChecks } from "@/components/pending-list/WorkflowStepChecks";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { cn } from "@/lib/cn";
import {
  countPendingStatuses,
  filterTasksByStatus,
  normalizeSearchText,
} from "@/lib/workflow";
import type { FamilyContactRecord } from "@/types/family";
import type { Patient, PatientSide } from "@/types/patient";
import type {
  PendingAttachment,
  PendingFilter,
  PendingTask,
} from "@/types/pending";

export interface PatientDetailModalProps {
  patient: Patient | null;
  tasks: PendingTask[];
  familyRecord?: FamilyContactRecord;
  onClose: () => void;
  onAddPending: (patientId: string) => void;
  onUpdateSide: (patientId: string, side: PatientSide) => void;
  onTogglePending: (taskId: string) => void;
  onToggleInProgress: (taskId: string) => void;
  onToggleCompleted: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onOpenAttachment: (patientId: string, attachmentId: string) => void;
  onAddAttachmentsToTask: (
    taskId: string,
    attachments: PendingAttachment[],
  ) => void;
}

const MODAL_FILTERS: readonly { key: PendingFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "pending", label: "Pendiente" },
  { key: "in_progress", label: "En proceso" },
  { key: "completed", label: "Finalizado" },
];

export function PatientDetailModal({
  patient,
  tasks,
  familyRecord,
  onClose,
  onAddPending,
  onUpdateSide,
  onTogglePending,
  onToggleInProgress,
  onToggleCompleted,
  onDeleteTask,
  onOpenAttachment,
  onAddAttachmentsToTask,
}: PatientDetailModalProps) {
  const [statusFilter, setStatusFilter] = useState<PendingFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const counts = useMemo(() => countPendingStatuses(tasks), [tasks]);

  const visibleTasks = useMemo(() => {
    const byStatus = filterTasksByStatus(tasks, statusFilter);
    const normalized = normalizeSearchText(searchQuery);
    if (!normalized) return byStatus;
    return byStatus.filter((task) =>
      normalizeSearchText(`${task.title} ${task.scheduledDate}`).includes(
        normalized,
      ),
    );
  }, [tasks, statusFilter, searchQuery]);

  if (!patient) return null;

  const familyBadge =
    familyRecord?.status === "informed" ? (
      <Badge variant="done">Familiar informado</Badge>
    ) : familyRecord?.status === "not_informed" ? (
      <Badge variant="alert">Familiar no informado</Badge>
    ) : (
      <Badge variant="neutral">Familiar sin registro</Badge>
    );

  const taskCountLabel =
    tasks.length === 1
      ? "1 pendiente registrado"
      : `${tasks.length} pendientes registrados`;

  return (
    <Modal
      open={Boolean(patient)}
      onClose={onClose}
      size="3xl"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span>
            {patient.firstName} {patient.lastName}
          </span>
          <Badge variant="primary">{patient.bedNumber}</Badge>
          <div
            className="inline-flex items-center gap-1"
            role="group"
            aria-label="Cambiar lado del paciente"
          >
            {(["A", "B"] as const).map((option) => {
              const selected = patient.side === option;
              const activeClass =
                option === "A"
                  ? "border-primary-border bg-primary-soft text-primary"
                  : "border-status-progress-border bg-status-progress-soft text-status-progress";
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateSide(patient.id, option)}
                  className={cn(
                    "cursor-pointer rounded-lg border px-2 py-0.5 text-xs font-bold transition-colors",
                    selected
                      ? activeClass
                      : "border-border bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  Lado {option}
                </button>
              );
            })}
          </div>
          {familyBadge}
        </div>
      }
      subtitle={
        <div className="flex flex-wrap items-center gap-2 pt-0.5 tabular-nums">
          <span className="font-mono">DNI {patient.dni}</span>
          {patient.phone ? (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                <span>{patient.phone}</span>
              </span>
            </>
          ) : null}
          <span>·</span>
          <span>{taskCountLabel}</span>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          {tasks.length >= 2 ? (
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filtrar pendientes del paciente"
            >
              {MODAL_FILTERS.map((option) => {
                const selected = statusFilter === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setStatusFilter(option.key)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label} ({counts[option.key]})
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {tasks.length >= 6 ? (
              <div className="relative w-full sm:w-52">
                <Search
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Filtrar estudio..."
                  aria-label="Buscar entre los pendientes del paciente"
                  className="py-1 pr-7 pl-8 text-xs"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Limpiar filtro"
                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                ) : null}
              </div>
            ) : null}

            <Button
              size="sm"
              onClick={() => onAddPending(patient.id)}
              className="shrink-0"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Agregar pendiente</span>
            </Button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-6 w-6" strokeWidth={1.75} />}
            title="Sin pendientes registrados"
            description="Usa el botón Agregar pendiente para registrar el primer estudio del paciente."
          />
        ) : visibleTasks.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="h-5 w-5" strokeWidth={1.75} />}
            title="Sin resultados en este filtro"
            description="Cambia el filtro de estado para ver los demás pendientes del paciente."
          />
        ) : (
          <div className="divide-border border-border bg-card divide-y overflow-hidden rounded-xl border">
            {visibleTasks.map((task) => (
              <WorkflowStepChecks
                key={task.id}
                task={task}
                onTogglePending={onTogglePending}
                onToggleInProgress={onToggleInProgress}
                onToggleCompleted={onToggleCompleted}
                onDeleteTask={onDeleteTask}
                onOpenAttachment={(attachmentId) =>
                  onOpenAttachment(patient.id, attachmentId)
                }
                onAddAttachments={onAddAttachmentsToTask}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
