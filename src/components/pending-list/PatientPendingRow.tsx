"use client";

import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  FileImage,
  FlaskConical,
  Hourglass,
  Pencil,
  Plus,
  RotateCcw,
  ScrollText,
  StickyNote,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { HospitalBedBadge } from "@/components/shared/ui/HospitalBedBadge";
import { PatientSideBadge } from "@/components/shared/ui/PatientSideBadge";
import { cn } from "@/lib/cn";
import { formatDateDMY, formatShortDateDM } from "@/lib/dates";
import { formatLabDateTimeFull } from "@/lib/labAnalytics";
import { getPatientFullName } from "@/lib/patient";
import { countPendingStatuses } from "@/lib/workflow";
import type { Patient } from "@/types/patient";
import type { PendingColumnId, PendingTask, RowDensity } from "@/types/pending";

export interface PatientPendingRowProps {
  patient: Patient;
  tasks: PendingTask[];
  labCount: number;
  labAbnormalCount: number;
  labCriticalCount: number;
  labLatestCollectedAt: string | null;
  attachmentCount: number;
  density: RowDensity;
  columnOrder: readonly PendingColumnId[];
  draggedColumn: PendingColumnId | null;
  dropTargetColumn: PendingColumnId | null;
  onInspect: (patientId: string) => void;
  onViewProfile: (patientId: string) => void;
  onAddPending: (patientId: string) => void;
  onViewAttachments: (patientId: string) => void;
  onEditPatient: (patientId: string) => void;
  onDeletePatient: (patientId: string) => void;
  onDischargePatient?: (patientId: string) => void;
  onReadmitPatient?: (patientId: string) => void;
  onOpenAdmissionNote?: (patientId: string) => void;
}

function renderStatusContent(tasks: PendingTask[], density: RowDensity) {
  if (tasks.length === 0) {
    return (
      <Badge variant="neutral" className="whitespace-nowrap">
        Sin pendientes
      </Badge>
    );
  }

  if (density === "states") {
    const counts = countPendingStatuses(tasks);
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {counts.pending > 0 ? (
          <Badge variant="pending" className="whitespace-nowrap">
            <Hourglass className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span>{counts.pending} Pendiente</span>
          </Badge>
        ) : null}
        {counts.in_progress > 0 ? (
          <Badge variant="progress" className="whitespace-nowrap">
            <Activity className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span>{counts.in_progress} En proceso</span>
          </Badge>
        ) : null}
        {counts.completed > 0 ? (
          <Badge variant="done" className="whitespace-nowrap">
            <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span>{counts.completed} Finalizado</span>
          </Badge>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tasks.map((task) => {
        if (task.status === "pending") {
          return (
            <Badge
              key={task.id}
              variant="pending"
              className="rounded-lg font-medium"
            >
              <Hourglass className="h-3 w-3 shrink-0" strokeWidth={2} />
              <span>
                {task.title} · {formatShortDateDM(task.scheduledDate)}
              </span>
            </Badge>
          );
        }
        if (task.status === "in_progress") {
          return (
            <Badge
              key={task.id}
              variant="progress"
              className="rounded-lg font-medium"
            >
              <Activity className="h-3 w-3 shrink-0" strokeWidth={2} />
              <span>
                {task.title} · {formatShortDateDM(task.scheduledDate)}
              </span>
            </Badge>
          );
        }
        return (
          <Badge
            key={task.id}
            variant="done"
            className="rounded-lg font-medium"
          >
            <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span>
              {task.title} · {formatShortDateDM(task.scheduledDate)}
            </span>
          </Badge>
        );
      })}
    </div>
  );
}

function renderLabAndImagingGroup(
  patient: Patient,
  labCount: number,
  labAbnormalCount: number,
  labCriticalCount: number,
  labLatestCollectedAt: string | null,
  attachmentCount: number,
  onViewAttachments: (patientId: string) => void,
) {
  const countLabel = labCount === 1 ? "1 control" : `${labCount} controles`;
  const lastDateLabel = labLatestCollectedAt
    ? ` · Último control: ${formatLabDateTimeFull(labLatestCollectedAt)}`
    : "";
  const fullName = getPatientFullName(patient);
  const labTitle =
    labCount === 0
      ? "Sin resultados de laboratorio (clic para abrir Laboratorio)"
      : `${countLabel}${lastDateLabel}`;

  const examsTitle =
    attachmentCount === 0
      ? "Sin imágenes/PDFs adjuntos (clic para adicionar)"
      : attachmentCount === 1
        ? "1 imagen/PDF adjunto (clic para ver)"
        : `${attachmentCount} imágenes/PDFs adjuntos (clic para ver)`;

  return (
    <div className="border-border bg-muted/60 inline-flex items-center gap-0.5 rounded-xl border p-0.5">
      <Link
        href={`/laboratorio?patientId=${patient.id}`}
        onClick={(event) => event.stopPropagation()}
        title={labTitle}
        aria-label={`Abrir Laboratorio de ${fullName} (${labCount} controles)`}
        className={cn(
          "focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none",
          labCriticalCount > 0
            ? "border-status-alert-border bg-status-alert-soft text-status-alert hover:bg-status-alert hover:text-status-alert-foreground"
            : labAbnormalCount > 0
              ? "border-status-pending-border bg-status-pending-soft text-status-pending hover:bg-status-pending hover:text-status-pending-foreground"
              : "text-muted-foreground hover:border-border hover:bg-card hover:text-primary border-transparent bg-transparent",
        )}
      >
        <FlaskConical className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        <span>{labCount}</span>
      </Link>

      <span aria-hidden="true" className="bg-border h-4 w-px shrink-0" />

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onViewAttachments(patient.id);
        }}
        title={examsTitle}
        aria-label={`Ver o adicionar imágenes y PDFs de ${fullName} (${attachmentCount})`}
        className={cn(
          "focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none",
          "text-muted-foreground hover:border-border hover:bg-card hover:text-primary border-transparent bg-transparent",
        )}
      >
        <FileImage className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
        <span>{attachmentCount}</span>
      </button>
    </div>
  );
}

export function PatientPendingRow({
  patient,
  tasks,
  labCount,
  labAbnormalCount,
  labCriticalCount,
  labLatestCollectedAt,
  attachmentCount,
  density,
  columnOrder,
  draggedColumn,
  dropTargetColumn,
  onInspect,
  onViewProfile,
  onAddPending,
  onViewAttachments,
  onEditPatient,
  onDeletePatient,
  onDischargePatient,
  onReadmitPatient,
  onOpenAdmissionNote,
}: PatientPendingRowProps) {
  const fullName = getPatientFullName(patient);
  const isDischarged = patient.status === "discharged";

  function renderCell(columnId: PendingColumnId) {
    const isDragged = draggedColumn === columnId;
    const isDropTarget =
      dropTargetColumn === columnId && draggedColumn !== columnId;

    const highlightClass = cn(
      "px-2 py-2.5 align-middle transition-colors lg:px-2.5 xl:px-3.5",
      isDragged && "opacity-45",
      isDropTarget && "bg-primary-soft",
    );

    switch (columnId) {
      case "patient":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "max-w-[180px] xl:max-w-[240px]")}
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onViewProfile(patient.id);
                }}
                title={`Ver datos de ${fullName}`}
                aria-label={`Ver datos de ${fullName}`}
                className="text-foreground hover:text-primary focus-visible:ring-primary min-w-0 flex-1 cursor-pointer truncate rounded text-left text-sm font-semibold transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-none"
              >
                {fullName}
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenAdmissionNote?.(patient.id);
                }}
                title={
                  patient.admissionNote
                    ? `Nota de Ingreso: ${patient.admissionNote}`
                    : "Agregar nota de ingreso"
                }
                aria-label={
                  patient.admissionNote
                    ? `Ver o editar nota de ingreso de ${fullName}`
                    : `Agregar nota de ingreso a ${fullName}`
                }
                className={cn(
                  "hover:bg-amber-500/10 hover:text-amber-500 focus-visible:ring-amber-500 shrink-0 cursor-pointer rounded p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none",
                  patient.admissionNote
                    ? "text-amber-500"
                    : "text-muted-foreground/45",
                )}
              >
                <StickyNote className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          </td>
        );
      case "dni":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "whitespace-nowrap")}
          >
            <span className="border-border bg-muted text-muted-foreground rounded-md border px-2 py-0.5 font-mono text-xs tabular-nums">
              {patient.dni}
            </span>
          </td>
        );
      case "bed":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "whitespace-nowrap")}
          >
            <HospitalBedBadge bedNumber={patient.bedNumber} />
          </td>
        );
      case "dischargeDate":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "whitespace-nowrap")}
          >
            {patient.dischargeDate ? (
              <span className="text-status-done text-xs font-semibold tabular-nums">
                {formatDateDMY(patient.dischargeDate)}
              </span>
            ) : (
              <span className="text-muted-foreground text-xs">—</span>
            )}
          </td>
        );
      case "side":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "text-center whitespace-nowrap")}
          >
            <PatientSideBadge side={patient.side} />
          </td>
        );
      case "studyCount":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "text-center whitespace-nowrap")}
          >
            {renderLabAndImagingGroup(
              patient,
              labCount,
              labAbnormalCount,
              labCriticalCount,
              labLatestCollectedAt,
              attachmentCount,
              onViewAttachments,
            )}
          </td>
        );
      case "status":
        return (
          <td key={columnId} className={highlightClass}>
            <button
              type="button"
              onClick={() => onInspect(patient.id)}
              title={`Ver y gestionar pendientes de ${fullName}`}
              aria-label={`Ver y gestionar pendientes de ${fullName}`}
              className="focus-visible:ring-primary inline-flex cursor-pointer rounded-xl text-left transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
            >
              {renderStatusContent(tasks, density)}
            </button>
          </td>
        );
      case "actions":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "text-center whitespace-nowrap")}
          >
            <div className="inline-flex items-center justify-center gap-1.5">
              {!isDischarged ? (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onAddPending(patient.id);
                  }}
                  title="Agregar pendiente"
                  aria-label={`Agregar pendiente a ${fullName}`}
                  className="border-border bg-muted text-muted-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>Pendiente</span>
                </button>
              ) : (
                <Link
                  href={`/epicrisis?patientId=${encodeURIComponent(patient.id)}`}
                  title="Ver o imprimir Epicrisis"
                  aria-label={`Ver Epicrisis de ${fullName}`}
                  className="border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <ScrollText
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.85}
                  />
                  <span>Epicrisis</span>
                </Link>
              )}

              {!isDischarged && onDischargePatient ? (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDischargePatient(patient.id);
                  }}
                  title="Dar de alta al paciente"
                  aria-label={`Dar de alta a ${fullName}`}
                  className="border-border bg-muted text-muted-foreground hover:border-status-done-border hover:bg-status-done-soft hover:text-status-done focus-visible:ring-primary inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5 shrink-0"
                  >
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M10.7 8.5a1.6 1.6 0 0 0 2.6 0" />
                    <path d="M4.5 9.5c1.2 2.5 3.1 3.8 5.2 4.2h4.6c2.1-.4 4-1.7 5.2-4.2" />
                    <path d="M7 20v-2.2a4.8 4.8 0 0 1 5-4.3 4.8 4.8 0 0 1 5 4.3V20" />
                  </svg>
                </button>
              ) : null}

              {isDischarged && onReadmitPatient ? (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onReadmitPatient(patient.id);
                  }}
                  title="Reingresar a hospitalizados"
                  aria-label={`Reingresar a ${fullName}`}
                  className="border-border bg-muted text-muted-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <RotateCcw
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                  />
                </button>
              ) : null}

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onEditPatient(patient.id);
                }}
                title="Editar datos del paciente"
                aria-label={`Editar datos de ${fullName}`}
                className="border-border bg-muted text-muted-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onDeletePatient(patient.id);
                }}
                title="Eliminar paciente"
                aria-label={`Eliminar paciente ${fullName}`}
                className="border-border bg-muted text-muted-foreground hover:border-status-alert-border hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              </button>
            </div>
          </td>
        );
    }
  }

  return (
    <tr className="hover:bg-card-hover transition-colors">
      {columnOrder.map((columnId) => renderCell(columnId))}
    </tr>
  );
}

export interface PatientPendingMobileCardProps {
  patient: Patient;
  tasks: PendingTask[];
  labCount: number;
  labAbnormalCount: number;
  labCriticalCount: number;
  labLatestCollectedAt: string | null;
  attachmentCount: number;
  completedPatientTasks: number;
  showSide: boolean;
  density: RowDensity;
  onInspect: (patientId: string) => void;
  onViewProfile: (patientId: string) => void;
  onAddPending: (patientId: string) => void;
  onViewAttachments: (patientId: string) => void;
  onEditPatient: (patientId: string) => void;
  onDeletePatient: (patientId: string) => void;
  onDischargePatient?: (patientId: string) => void;
  onReadmitPatient?: (patientId: string) => void;
  onOpenAdmissionNote?: (patientId: string) => void;
}

export function PatientPendingMobileCard({
  patient,
  tasks,
  labCount,
  labAbnormalCount,
  labCriticalCount,
  labLatestCollectedAt,
  attachmentCount,
  showSide,
  density,
  onInspect,
  onViewProfile,
  onAddPending,
  onViewAttachments,
  onEditPatient,
  onDeletePatient,
}: PatientPendingMobileCardProps) {
  const fullName = getPatientFullName(patient);
  return (
    <div className="hover:bg-card-hover space-y-2 px-4 py-3 transition-colors">
      {/* Fila 1: Nombre + HCL + Cama al lado | Acciones a la derecha */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onViewProfile(patient.id);
            }}
            title={`Ver datos de ${fullName}`}
            aria-label={`Ver datos de ${fullName}`}
            className="text-foreground hover:text-primary focus-visible:ring-primary max-w-full cursor-pointer truncate rounded text-left text-sm font-semibold transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-none"
          >
            {fullName}
          </button>
          <span className="border-border bg-muted text-muted-foreground shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-xs tabular-nums">
            {patient.dni}
          </span>
          <HospitalBedBadge bedNumber={patient.bedNumber} />
          {showSide ? <PatientSideBadge side={patient.side} /> : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onAddPending(patient.id);
            }}
            title="Agregar pendiente"
            aria-label={`Agregar pendiente a ${fullName}`}
            className="border-border bg-muted text-muted-foreground hover:border-primary hover:bg-primary-soft hover:text-primary inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Pendiente</span>
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onEditPatient(patient.id);
            }}
            title="Editar datos del paciente"
            aria-label={`Editar datos de ${fullName}`}
            className="border-border bg-muted text-muted-foreground hover:text-primary inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5"
          >
            <Pencil className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDeletePatient(patient.id);
            }}
            title="Eliminar paciente"
            aria-label={`Eliminar paciente ${fullName}`}
            className="border-border bg-muted text-muted-foreground hover:text-status-alert inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Fila 2: Laboratorio, imágenes y estados */}
      <div className="flex flex-wrap items-center gap-1.5">
        {renderLabAndImagingGroup(
          patient,
          labCount,
          labAbnormalCount,
          labCriticalCount,
          labLatestCollectedAt,
          attachmentCount,
          onViewAttachments,
        )}
        <button
          type="button"
          onClick={() => onInspect(patient.id)}
          title={`Ver y gestionar pendientes de ${fullName}`}
          aria-label={`Ver y gestionar pendientes de ${fullName}`}
          className="focus-visible:ring-primary inline-flex cursor-pointer rounded-xl text-left transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
        >
          {renderStatusContent(tasks, density)}
        </button>
      </div>
    </div>
  );
}
