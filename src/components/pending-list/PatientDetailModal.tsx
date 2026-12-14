"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BedDouble,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FlaskConical,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { WorkflowStepChecks } from "@/components/pending-list/WorkflowStepChecks";
import { Button } from "@/components/shared/ui/Button";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { PatientSideBadge } from "@/components/shared/ui/PatientSideBadge";
import { cn } from "@/lib/cn";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { formatDateDMY } from "@/lib/dates";
import { getPatientFullName } from "@/lib/patient";
import {
  countPendingStatuses,
  filterTasksByStatus,
  normalizeSearchText,
} from "@/lib/workflow";
import type { FamilyContactRecord } from "@/types/family";
import type { Patient } from "@/types/patient";
import type {
  PendingAttachment,
  PendingFilter,
  PendingStatus,
  PendingTask,
} from "@/types/pending";

export interface PatientDetailModalProps {
  patient: Patient | null;
  tasks: PendingTask[];
  familyRecord?: FamilyContactRecord;
  onClose: () => void;
  onAddPending: (patientId: string) => void;
  onTogglePending: (taskId: string) => void;
  onToggleInProgress: (taskId: string) => void;
  onToggleCompleted: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddAttachmentsToTask: (
    taskId: string,
    attachments: PendingAttachment[],
  ) => void;
  onUpdateStatusNote: (
    taskId: string,
    status: PendingStatus,
    note: string,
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
  onTogglePending,
  onToggleInProgress,
  onToggleCompleted,
  onDeleteTask,
  onAddAttachmentsToTask,
  onUpdateStatusNote,
}: PatientDetailModalProps) {
  const [statusFilter, setStatusFilter] = useState<PendingFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const counts = useMemo(() => countPendingStatuses(tasks), [tasks]);

  const { hcIngresoRecords } = usePendingStore();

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

  const fullName = getPatientFullName(patient);
  const drugAllergies =
    hcIngresoRecords[patient.id]?.pathologicalHistory?.drugAllergies;
  const hasRamsAlert = drugAllergies?.status === "SI";
  const ramsLabel =
    drugAllergies?.status === "SI"
      ? drugAllergies.description.trim() || "SÍ"
      : drugAllergies?.status === "NO"
        ? "NO"
        : "No registrado";

  const hasDemographics = Boolean(
    patient.admissionDate || patient.phone || drugAllergies,
  );

  const taskCountLabel =
    tasks.length === 1
      ? "1 pendiente registrado"
      : `${tasks.length} pendientes registrados`;

  const pendingCountText =
    tasks.length === 1 ? "1 pendiente" : `${tasks.length} pendientes`;

  return (
    <Modal
      open={Boolean(patient)}
      onClose={onClose}
      size="4xl"
      title={
        <div className="flex flex-wrap items-center justify-between gap-3 pr-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-foreground text-base font-bold tracking-tight sm:text-lg">
                {fullName}
              </span>
              <span className="border-primary-border bg-primary-soft text-primary inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                <BedDouble className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{patient.bedNumber}</span>
              </span>
              <PatientSideBadge side={patient.side} />
            </div>
            <div className="text-muted-foreground font-mono text-xs font-medium tabular-nums">
              DNI: {patient.dni}
            </div>
          </div>

          <span className="border-primary-border bg-primary-soft/50 text-primary inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold tabular-nums">
            <ClipboardList className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>{pendingCountText}</span>
          </span>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Barra de información clave del paciente (Fecha de ingreso, Teléfono, Alergias RAMS) */}
        <div className="border-border bg-muted/35 divide-border grid grid-cols-1 divide-y overflow-hidden rounded-2xl border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="bg-card border-border text-muted-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border">
              <CalendarDays className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <div className="min-w-0">
              <span className="text-muted-foreground block text-[11px] font-medium">
                Fecha de ingreso
              </span>
              <span className="text-foreground block truncate text-sm font-bold tabular-nums">
                {patient.admissionDate
                  ? formatDateDMY(patient.admissionDate)
                  : "No registrada"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 px-4 py-3">
            <span className="bg-card border-border text-muted-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border">
              <Phone className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <div className="min-w-0">
              <span className="text-muted-foreground block text-[11px] font-medium">
                Teléfono
              </span>
              <span className="text-foreground block truncate text-sm font-bold tabular-nums">
                {patient.phone || "No registrado"}
              </span>
            </div>
          </div>

          <div
            className={cn(
              "flex items-center gap-3 px-4 py-3 transition-colors",
              hasRamsAlert ? "bg-status-alert-soft/75" : "",
            )}
          >
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                hasRamsAlert
                  ? "border-status-alert-border bg-card text-status-alert"
                  : "border-border bg-card text-muted-foreground",
              )}
            >
              {hasRamsAlert ? (
                <AlertTriangle className="h-4 w-4" strokeWidth={2} />
              ) : (
                <ShieldCheck className="h-4 w-4" strokeWidth={1.85} />
              )}
            </span>
            <div className="min-w-0">
              <span className="text-muted-foreground block text-[11px] font-medium">
                Alergias (RAMS)
              </span>
              <span
                title={ramsLabel}
                className={cn(
                  "block truncate text-sm font-bold",
                  hasRamsAlert ? "text-status-alert" : "text-foreground",
                )}
              >
                {ramsLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Barra de filtros y acciones */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {tasks.length > 0 ? (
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
                      "cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums transition-all",
                      selected
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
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
              <div className="relative w-full sm:w-48">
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
                  className="py-1.5 pr-7 pl-8 text-xs"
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

            <Link
              href={`/laboratorio?patientId=${patient.id}`}
              onClick={onClose}
              className="border-primary-border bg-primary-soft/60 text-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <FlaskConical className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Laboratorio</span>
            </Link>

            <Button
              size="sm"
              onClick={() => onAddPending(patient.id)}
              className="shrink-0 rounded-xl"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Agregar pendiente</span>
            </Button>
          </div>
        </div>

        {/* Lista de pendientes en tarjetas limpias */}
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
        ) : statusFilter !== "all" ? (
          <div className="border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border shadow-xs">
            {visibleTasks.map((task) => (
              <WorkflowStepChecks
                key={task.id}
                task={task}
                hideStepper
                onTogglePending={onTogglePending}
                onToggleInProgress={onToggleInProgress}
                onToggleCompleted={onToggleCompleted}
                onDeleteTask={onDeleteTask}
                onAddAttachments={onAddAttachmentsToTask}
                onUpdateStatusNote={onUpdateStatusNote}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleTasks.map((task) => (
              <div
                key={task.id}
                className="border-border bg-card overflow-hidden rounded-2xl border shadow-xs transition-shadow hover:shadow-sm"
              >
                <WorkflowStepChecks
                  task={task}
                  onTogglePending={onTogglePending}
                  onToggleInProgress={onToggleInProgress}
                  onToggleCompleted={onToggleCompleted}
                  onDeleteTask={onDeleteTask}
                  onAddAttachments={onAddAttachmentsToTask}
                  onUpdateStatusNote={onUpdateStatusNote}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
