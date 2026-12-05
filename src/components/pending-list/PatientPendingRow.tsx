"use client";

import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Hourglass,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { HospitalBedBadge } from "@/components/shared/ui/HospitalBedBadge";
import { PatientSideBadge } from "@/components/shared/ui/PatientSideBadge";
import { cn } from "@/lib/cn";
import { formatShortDateDM } from "@/lib/dates";
import { countPendingStatuses } from "@/lib/workflow";
import type { Patient } from "@/types/patient";
import type { PendingColumnId, PendingTask, RowDensity } from "@/types/pending";

export interface PatientPendingRowProps {
  patient: Patient;
  tasks: PendingTask[];
  totalPatientTasks: number;
  attachmentCount: number;
  density: RowDensity;
  columnOrder: readonly PendingColumnId[];
  draggedColumn: PendingColumnId | null;
  dropTargetColumn: PendingColumnId | null;
  onInspect: (patientId: string) => void;
  onAddPending: (patientId: string) => void;
  onViewAttachments: (patientId: string) => void;
  onEditPatient: (patientId: string) => void;
  onDeletePatient: (patientId: string) => void;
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

function MicroscopeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5 shrink-0"
    >
      {/* Base redondeada liviana */}
      <rect
        x="4.5"
        y="18.5"
        width="15"
        height="2.2"
        rx="1.1"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      {/* Soporte bajo platina y platina */}
      <path
        d="M7 18.5V16H9.8V18.5"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <rect
        x="5"
        y="14.2"
        width="7"
        height="1.6"
        rx="0.5"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      {/* Articulación inferior */}
      <path
        d="M11 18.5C11.8 15.8 15.2 15.8 16 18.5"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <circle cx="13.5" cy="17" r="0.7" stroke="currentColor" strokeWidth="1" />
      {/* Brazo curvo con aire interior */}
      <path
        d="M16.2 8.2C19.6 9.4 20 14.4 16 17"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M15.2 10C17.2 10.8 17.4 13.6 15 15.3"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Tubo óptico inclinado liviano */}
      <g transform="rotate(34 11.2 7.5)">
        <rect
          x="9.5"
          y="1"
          width="3.4"
          height="1.9"
          rx="0.8"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <path
          d="M10.6 2.9V4M11.8 2.9V4"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <path
          d="M9.2 4H13.2V9.6L12 11.1H10.4L9.2 9.6V4Z"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M10.2 11.1H12.2V12.4C12.2 12.8 11.9 13 11.5 13H10.9C10.5 13 10.2 12.8 10.2 12.4V11.1Z"
          stroke="currentColor"
          strokeWidth="1.1"
        />
      </g>
      {/* Perilla de enfoque */}
      <circle
        cx="14.6"
        cy="8.2"
        r="1.85"
        fill="var(--muted)"
        stroke="currentColor"
        strokeWidth="1.15"
      />
    </svg>
  );
}

function renderStudiesAndExamsGroup(
  patient: Patient,
  totalStudies: number,
  attachmentCount: number,
  onViewAttachments: (patientId: string) => void,
) {
  const studiesTitle =
    totalStudies === 1
      ? "1 estudio en total"
      : `${totalStudies} estudios en total`;
  const examsTitle =
    attachmentCount === 0
      ? "Sin exámenes/imágenes adjuntos (clic para adicionar)"
      : attachmentCount === 1
        ? "1 examen/imagen adjunto (clic para ver)"
        : `${attachmentCount} exámenes/imágenes adjuntos (clic para ver)`;

  return (
    <div className="border-border bg-muted/60 inline-flex items-center gap-0.5 rounded-xl border p-0.5">
      <span
        title={studiesTitle}
        className="text-foreground inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums"
      >
        <ClipboardList
          className="text-muted-foreground h-4 w-4 shrink-0"
          strokeWidth={1.85}
        />
        <span>{totalStudies}</span>
      </span>

      <span
        aria-hidden="true"
        className="bg-border h-4 w-px shrink-0"
      />

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onViewAttachments(patient.id);
        }}
        title={examsTitle}
        aria-label={`Ver o adicionar exámenes e imágenes de ${patient.firstName} ${patient.lastName} (${attachmentCount})`}
        className={cn(
          "focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none",
          attachmentCount > 0
            ? "border-primary-border bg-primary-soft text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground"
            : "border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-primary",
        )}
      >
        <MicroscopeIcon />
        <span>{attachmentCount}</span>
      </button>
    </div>
  );
}

export function PatientPendingRow({
  patient,
  tasks,
  totalPatientTasks,
  attachmentCount,
  density,
  columnOrder,
  draggedColumn,
  dropTargetColumn,
  onInspect,
  onAddPending,
  onViewAttachments,
  onEditPatient,
  onDeletePatient,
}: PatientPendingRowProps) {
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
            <span className="text-foreground block truncate text-sm font-semibold">
              {patient.firstName} {patient.lastName}
            </span>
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
            {renderStudiesAndExamsGroup(
              patient,
              totalPatientTasks,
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
              title={`Ver y gestionar pendientes de ${patient.firstName} ${patient.lastName}`}
              aria-label={`Ver y gestionar pendientes de ${patient.firstName} ${patient.lastName}`}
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
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onAddPending(patient.id);
                }}
                title="Agregar pendiente"
                aria-label={`Agregar pendiente a ${patient.firstName} ${patient.lastName}`}
                className="border-primary-border bg-primary-soft text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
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
                aria-label={`Editar datos de ${patient.firstName} ${patient.lastName}`}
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
                aria-label={`Eliminar paciente ${patient.firstName} ${patient.lastName}`}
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
  totalPatientTasks: number;
  attachmentCount: number;
  completedPatientTasks: number;
  showSide: boolean;
  density: RowDensity;
  onInspect: (patientId: string) => void;
  onAddPending: (patientId: string) => void;
  onViewAttachments: (patientId: string) => void;
  onEditPatient: (patientId: string) => void;
  onDeletePatient: (patientId: string) => void;
}

export function PatientPendingMobileCard({
  patient,
  tasks,
  totalPatientTasks,
  attachmentCount,
  showSide,
  density,
  onInspect,
  onAddPending,
  onViewAttachments,
  onEditPatient,
  onDeletePatient,
}: PatientPendingMobileCardProps) {
  return (
    <div className="hover:bg-card-hover space-y-2 px-4 py-3 transition-colors">
      {/* Fila 1: Nombre + HCL + Cama al lado | Acciones a la derecha */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="text-foreground truncate text-sm font-semibold">
            {patient.firstName} {patient.lastName}
          </span>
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
            aria-label={`Agregar pendiente a ${patient.firstName} ${patient.lastName}`}
            className="border-primary-border bg-primary-soft text-primary inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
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
            aria-label={`Editar datos de ${patient.firstName} ${patient.lastName}`}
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
            aria-label={`Eliminar paciente ${patient.firstName} ${patient.lastName}`}
            className="border-border bg-muted text-muted-foreground hover:text-status-alert inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Fila 2: Estudios / exámenes (microscopio) y estados */}
      <div className="flex flex-wrap items-center gap-1.5">
        {renderStudiesAndExamsGroup(
          patient,
          totalPatientTasks,
          attachmentCount,
          onViewAttachments,
        )}
        <button
          type="button"
          onClick={() => onInspect(patient.id)}
          title={`Ver y gestionar pendientes de ${patient.firstName} ${patient.lastName}`}
          aria-label={`Ver y gestionar pendientes de ${patient.firstName} ${patient.lastName}`}
          className="focus-visible:ring-primary inline-flex cursor-pointer rounded-xl text-left transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
        >
          {renderStatusContent(tasks, density)}
        </button>
      </div>
    </div>
  );
}
