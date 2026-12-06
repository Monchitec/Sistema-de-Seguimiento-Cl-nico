"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, FlaskConical, Plus, Search, X } from "lucide-react";
import { WorkflowStepChecks } from "@/components/pending-list/WorkflowStepChecks";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { PatientRaceBadge } from "@/components/shared/ui/PatientRaceBadge";
import { PatientSideBadge } from "@/components/shared/ui/PatientSideBadge";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import {
  calculateAgeYears,
  getMaritalStatusLabel,
  getPatientFullName,
} from "@/lib/patient";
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
      <Badge variant="success">Familiar informado</Badge>
    ) : familyRecord?.status === "not_informed" ? (
      <Badge variant="alert">Familiar no informado</Badge>
    ) : (
      <Badge variant="neutral">Familiar sin registro</Badge>
    );

  const taskCountLabel =
    tasks.length === 1
      ? "1 pendiente registrado"
      : `${tasks.length} pendientes registrados`;

  const fullName = getPatientFullName(patient);
  const age = calculateAgeYears(patient.birthDate);
  const maritalLabel = getMaritalStatusLabel(patient.maritalStatus);
  const hasDemographics = Boolean(
    patient.admissionDate ||
    patient.birthDate ||
    patient.occupation ||
    maritalLabel ||
    patient.phone ||
    patient.address,
  );

  return (
    <Modal
      open={Boolean(patient)}
      onClose={onClose}
      size="3xl"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span>{fullName}</span>
          <Badge variant="primary">{patient.bedNumber}</Badge>
          <PatientSideBadge side={patient.side} />
          {patient.sex ? (
            <Badge variant="neutral" title={`Sexo: ${patient.sex}`}>
              {patient.sex}
            </Badge>
          ) : null}
          <PatientRaceBadge race={patient.race} />
          {familyBadge}
        </div>
      }
      subtitle={
        <div className="flex flex-wrap items-center gap-2 pt-0.5 tabular-nums">
          <span className="font-mono">HCL {patient.dni}</span>
          <span>·</span>
          <span>{taskCountLabel}</span>
        </div>
      }
    >
      <div className="space-y-3">
        {hasDemographics ? (
          <div className="border-border bg-muted/50 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border px-3.5 py-2.5 text-xs sm:grid-cols-3">
            {patient.admissionDate ? (
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
                  Fecha de Ingreso
                </span>
                <span className="text-foreground font-medium tabular-nums">
                  {formatDateDMY(patient.admissionDate)}
                </span>
              </div>
            ) : null}
            {patient.birthDate ? (
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
                  Nacimiento
                </span>
                <span className="text-foreground font-medium tabular-nums">
                  {formatDateDMY(patient.birthDate)}
                  {age !== null ? ` (${age} años)` : ""}
                </span>
              </div>
            ) : null}
            {patient.occupation ? (
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
                  Ocupación
                </span>
                <span className="text-foreground font-medium">
                  {patient.occupation}
                </span>
              </div>
            ) : null}
            {maritalLabel ? (
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
                  Estado Civil
                </span>
                <span className="text-foreground font-medium">
                  {maritalLabel}
                </span>
              </div>
            ) : null}
            {patient.phone ? (
              <div>
                <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
                  Teléfono
                </span>
                <span className="text-foreground font-medium tabular-nums">
                  {patient.phone}
                </span>
              </div>
            ) : null}
            {patient.address ? (
              <div className="col-span-2 sm:col-span-1">
                <span className="text-muted-foreground block text-[10px] font-semibold tracking-wide uppercase">
                  Dirección
                </span>
                <span
                  className="text-foreground block truncate font-medium"
                  title={patient.address}
                >
                  {patient.address}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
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

            <Link
              href={`/laboratorio?patientId=${patient.id}`}
              onClick={onClose}
              className="border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <FlaskConical className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Laboratorio</span>
            </Link>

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
                onAddAttachments={onAddAttachmentsToTask}
                onUpdateStatusNote={onUpdateStatusNote}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
