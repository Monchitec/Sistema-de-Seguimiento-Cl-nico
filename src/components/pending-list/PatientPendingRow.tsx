"use client";

import {
  CheckCircle2,
  ClipboardPlus,
  Eye,
  HardHat,
  Hourglass,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { cn } from "@/lib/cn";
import { formatShortDateDM } from "@/lib/dates";
import { countPendingStatuses } from "@/lib/workflow";
import type { Patient } from "@/types/patient";
import type { PendingColumnId, PendingTask, RowDensity } from "@/types/pending";

export interface PatientPendingRowProps {
  patient: Patient;
  tasks: PendingTask[];
  totalPatientTasks: number;
  density: RowDensity;
  columnOrder: readonly PendingColumnId[];
  draggedColumn: PendingColumnId | null;
  dropTargetColumn: PendingColumnId | null;
  onInspect: (patientId: string) => void;
  onAddPending: (patientId: string) => void;
}

function renderStatusContent(tasks: PendingTask[], density: RowDensity) {
  if (tasks.length === 0) {
    return <Badge variant="neutral">Sin pendientes</Badge>;
  }

  if (density === "states") {
    const counts = countPendingStatuses(tasks);
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {counts.pending > 0 ? (
          <Badge variant="pending">
            <Hourglass className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span>{counts.pending} Pendiente</span>
          </Badge>
        ) : null}
        {counts.in_progress > 0 ? (
          <Badge variant="progress">
            <HardHat className="h-3 w-3 shrink-0" strokeWidth={2} />
            <span>{counts.in_progress} En proceso</span>
          </Badge>
        ) : null}
        {counts.completed > 0 ? (
          <Badge variant="done">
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
              <HardHat className="h-3 w-3 shrink-0" strokeWidth={2} />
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

function renderStudyCountCell(total: number) {
  const label = total === 1 ? "1 estudio" : `${total} estudios`;
  return (
    <span className="text-foreground text-xs font-semibold tabular-nums">
      {label}
    </span>
  );
}

export function PatientPendingRow({
  patient,
  tasks,
  totalPatientTasks,
  density,
  columnOrder,
  draggedColumn,
  dropTargetColumn,
  onInspect,
  onAddPending,
}: PatientPendingRowProps) {
  function renderCell(columnId: PendingColumnId) {
    const isDragged = draggedColumn === columnId;
    const isDropTarget =
      dropTargetColumn === columnId && draggedColumn !== columnId;

    const highlightClass = cn(
      "px-4 py-2.5 align-middle transition-colors",
      isDragged && "opacity-45",
      isDropTarget && "bg-primary-soft",
    );

    switch (columnId) {
      case "patient":
        return (
          <td key={columnId} className={cn(highlightClass, "max-w-[260px]")}>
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
            <Badge variant="primary" className="rounded-lg">
              {patient.bedNumber}
            </Badge>
          </td>
        );
      case "studyCount":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "text-center whitespace-nowrap")}
          >
            {renderStudyCountCell(totalPatientTasks)}
          </td>
        );
      case "status":
        return (
          <td key={columnId} className={highlightClass}>
            {renderStatusContent(tasks, density)}
          </td>
        );
      case "actions":
        return (
          <td
            key={columnId}
            className={cn(highlightClass, "text-right whitespace-nowrap")}
          >
            <div className="inline-flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onInspect(patient.id);
                }}
                aria-label={`Ver pendientes de ${patient.firstName} ${patient.lastName}`}
                className="border-border bg-muted text-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Ver</span>
              </button>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onAddPending(patient.id);
                }}
                title="Agregar pendiente"
                aria-label={`Agregar pendiente a ${patient.firstName} ${patient.lastName}`}
                className="border-primary-border bg-primary-soft text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <ClipboardPlus className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </td>
        );
    }
  }

  return (
    <tr
      onClick={() => onInspect(patient.id)}
      className="hover:bg-card-hover cursor-pointer transition-colors"
    >
      {columnOrder.map((columnId) => renderCell(columnId))}
    </tr>
  );
}

export interface PatientPendingMobileCardProps {
  patient: Patient;
  tasks: PendingTask[];
  totalPatientTasks: number;
  completedPatientTasks: number;
  density: RowDensity;
  onInspect: (patientId: string) => void;
  onAddPending: (patientId: string) => void;
}

export function PatientPendingMobileCard({
  patient,
  tasks,
  totalPatientTasks,
  density,
  onInspect,
  onAddPending,
}: PatientPendingMobileCardProps) {
  const studyLabel =
    totalPatientTasks === 1 ? "1 estudio" : `${totalPatientTasks} estudios`;

  return (
    <div
      onClick={() => onInspect(patient.id)}
      className="hover:bg-card-hover cursor-pointer space-y-2 px-4 py-3 transition-colors"
    >
      {/* Fila 1: Nombre + DNI + Cama al lado | Acciones a la derecha */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="text-foreground truncate text-sm font-semibold">
            {patient.firstName} {patient.lastName}
          </span>
          <span className="border-border bg-muted text-muted-foreground shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-xs tabular-nums">
            {patient.dni}
          </span>
          <Badge variant="primary" className="rounded-lg">
            {patient.bedNumber}
          </Badge>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onInspect(patient.id);
            }}
            aria-label={`Ver pendientes de ${patient.firstName} ${patient.lastName}`}
            className="border-border bg-muted text-foreground inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Ver</span>
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onAddPending(patient.id);
            }}
            title="Agregar pendiente"
            aria-label={`Agregar pendiente a ${patient.firstName} ${patient.lastName}`}
            className="border-primary-border bg-primary-soft text-primary inline-flex cursor-pointer items-center justify-center rounded-xl border p-1.5"
          >
            <ClipboardPlus className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Fila 2: Solo cantidad de estudios y estados */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="neutral">{studyLabel}</Badge>
        {renderStatusContent(tasks, density)}
      </div>
    </div>
  );
}
