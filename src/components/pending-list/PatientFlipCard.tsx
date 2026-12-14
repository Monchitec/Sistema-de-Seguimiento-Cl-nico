"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  BedDouble,
  CheckCircle2,
  ClipboardCheck,
  FileImage,
  FlaskConical,
  Hourglass,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import { formatLabDateTimeFull } from "@/lib/labAnalytics";
import { calculateAgeYears, getPatientFullName } from "@/lib/patient";
import { countPendingStatuses } from "@/lib/workflow";
import type { FamilyContactRecord } from "@/types/family";
import type { Patient } from "@/types/patient";
import type { PendingTask } from "@/types/pending";

export interface PatientFlipCardProps {
  patient: Patient;
  tasks: PendingTask[];
  familyRecord?: FamilyContactRecord;
  labCount: number;
  labAbnormalCount: number;
  labCriticalCount: number;
  labLatestCollectedAt: string | null;
  attachmentCount: number;
  showSide: boolean;
  index: number;
  onInspect: (patientId: string) => void;
  onViewProfile: (patientId: string) => void;
  onAddPending: (patientId: string) => void;
  onViewAttachments: (patientId: string) => void;
  onEditPatient: (patientId: string) => void;
  onDeletePatient: (patientId: string) => void;
}

export function PatientFlipCard({
  patient,
  tasks,
  familyRecord,
  labCount,
  labAbnormalCount,
  labCriticalCount,
  labLatestCollectedAt,
  attachmentCount,
  showSide,
  index,
  onInspect,
  onViewProfile,
  onAddPending,
  onViewAttachments,
  onEditPatient,
  onDeletePatient,
}: PatientFlipCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  const fullName = getPatientFullName(patient);
  const age = calculateAgeYears(patient.birthDate);
  const counts = countPendingStatuses(tasks);
  const totalTasks = tasks.length;

  const labCountLabel = labCount === 1 ? "1 control" : `${labCount} controles`;
  const labLastDateLabel = labLatestCollectedAt
    ? ` · Último control: ${formatLabDateTimeFull(labLatestCollectedAt)}`
    : "";
  const labTitle =
    labCount === 0
      ? "Sin resultados de laboratorio (clic para abrir Laboratorio)"
      : `${labCountLabel}${labLastDateLabel}`;

  const examsTitle =
    attachmentCount === 0
      ? "Sin imágenes/PDFs adjuntos (clic para adicionar)"
      : attachmentCount === 1
        ? "1 imagen/PDF adjunto (clic para ver)"
        : `${attachmentCount} imágenes/PDFs adjuntos (clic para ver)`;

  const cleanBed = patient.bedNumber.replace(/^Cama\s+/i, "");

  return (
    <div
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      className="patient-flip-scene animate-fade-up h-[312px] w-full"
    >
      <div className={cn("patient-flip-inner", isFlipped && "is-flipped")}>
        {/* CARA FRONTAL: Estructura limpia por secciones */}
        <article
          aria-hidden={isFlipped}
          onClick={() => setIsFlipped(true)}
          className={cn(
            "patient-flip-face patient-flip-card-surface border-border bg-card absolute inset-0 flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5",
            isFlipped && "pointer-events-none",
          )}
        >
          <div className="space-y-3">
            {/* Sección 1: Datos del paciente */}
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onViewProfile(patient.id);
                  }}
                  title={`Ver datos de ${fullName}`}
                  aria-label={`Ver datos de ${fullName}`}
                  className="text-foreground hover:text-primary focus-visible:ring-primary min-w-0 cursor-pointer truncate rounded text-left text-sm font-bold tracking-tight transition-colors hover:underline focus-visible:ring-2 focus-visible:outline-none"
                >
                  {fullName}
                </button>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setIsFlipped(true);
                  }}
                  title="Voltear tarjeta para ver el detalle de estados"
                  aria-label={`Voltear tarjeta de ${fullName} para ver estados`}
                  className="border-border bg-muted text-muted-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <RotateCw className="h-3 w-3 shrink-0" strokeWidth={2} />
                  <span>Estados</span>
                </button>
              </div>

              <div className="text-muted-foreground flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums">
                <span className="font-mono font-semibold">
                  DNI {patient.dni}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium">
                  <BedDouble
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                  />
                  <span>{cleanBed}</span>
                </span>
                {showSide && patient.side ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium">Lado {patient.side}</span>
                  </>
                ) : null}
                {age !== null ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{age} a</span>
                  </>
                ) : null}
              </div>

              <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums">
                {patient.phone ? (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                    <span>{patient.phone}</span>
                  </span>
                ) : null}
                {familyRecord?.status === "informed" ? (
                  <span className="text-status-done inline-flex items-center gap-1 font-medium">
                    <span className="bg-status-done h-1.5 w-1.5 rounded-full" />
                    Familiar informado
                  </span>
                ) : familyRecord?.status === "not_informed" ? (
                  <span className="text-status-alert inline-flex items-center gap-1 font-medium">
                    <span className="bg-status-alert h-1.5 w-1.5 rounded-full" />
                    Familiar no informado
                  </span>
                ) : null}
              </div>
            </div>

            {/* Sección 2: Pruebas (Laboratorio e Imágenes en bloque neutro) */}
            <div className="space-y-1">
              <div className="text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
                Pruebas
              </div>
              <div className="border-border bg-muted/40 grid grid-cols-2 divide-x overflow-hidden rounded-xl border">
                <Link
                  href={`/laboratorio?patientId=${patient.id}`}
                  onClick={(event) => event.stopPropagation()}
                  title={labTitle}
                  className="hover:bg-card-hover focus-visible:ring-primary flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="text-foreground inline-flex items-center gap-1.5 font-medium">
                    <FlaskConical
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        labCriticalCount > 0
                          ? "text-status-alert"
                          : labAbnormalCount > 0
                            ? "text-status-pending"
                            : "text-muted-foreground",
                      )}
                      strokeWidth={2}
                    />
                    <span>Lab</span>
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 font-bold tabular-nums",
                      labCriticalCount > 0
                        ? "text-status-alert"
                        : labAbnormalCount > 0
                          ? "text-status-pending"
                          : "text-foreground",
                    )}
                  >
                    {labCriticalCount > 0 || labAbnormalCount > 0 ? (
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          labCriticalCount > 0
                            ? "bg-status-alert"
                            : "bg-status-pending",
                        )}
                      />
                    ) : null}
                    {labCount}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onViewAttachments(patient.id);
                  }}
                  title={examsTitle}
                  className="border-border hover:bg-card-hover focus-visible:ring-primary flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <span className="text-foreground inline-flex items-center gap-1.5 font-medium">
                    <FileImage
                      className="text-muted-foreground h-3.5 w-3.5 shrink-0"
                      strokeWidth={1.85}
                    />
                    <span>Imágenes</span>
                  </span>
                  <span className="text-foreground font-bold tabular-nums">
                    {attachmentCount}
                  </span>
                </button>
              </div>
            </div>

            {/* Sección 3: Pendientes (abre el detalle sin voltear la tarjeta) */}
            <div className="space-y-1">
              <div className="text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
                Pendientes
              </div>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onInspect(patient.id);
                }}
                title={`Ver y gestionar pendientes de ${fullName}`}
                aria-label={`Ver y gestionar pendientes de ${fullName}`}
                className="focus-visible:ring-primary inline-flex cursor-pointer flex-wrap items-center gap-1.5 rounded-xl text-left transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
              >
                {totalTasks === 0 ? (
                  <Badge variant="neutral">Sin pendientes</Badge>
                ) : (
                  <>
                    {counts.pending > 0 ? (
                      <Badge variant="pending">
                        <Hourglass
                          className="h-3 w-3 shrink-0"
                          strokeWidth={2}
                        />
                        <span>{counts.pending} Pendiente</span>
                      </Badge>
                    ) : null}
                    {counts.in_progress > 0 ? (
                      <Badge variant="progress">
                        <Activity
                          className="h-3 w-3 shrink-0"
                          strokeWidth={2}
                        />
                        <span>{counts.in_progress} En proceso</span>
                      </Badge>
                    ) : null}
                    {counts.completed > 0 ? (
                      <Badge variant="done">
                        <CheckCircle2
                          className="h-3 w-3 shrink-0"
                          strokeWidth={2}
                        />
                        <span>{counts.completed} Finalizado</span>
                      </Badge>
                    ) : null}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Pie de acciones limpio */}
          <div className="border-border flex items-center justify-between gap-2 border-t pt-2.5">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onAddPending(patient.id);
              }}
              className="border-border bg-muted text-muted-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Pendiente</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onEditPatient(patient.id);
                }}
                title="Editar datos del paciente"
                aria-label={`Editar datos de ${fullName}`}
                className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-primary inline-flex cursor-pointer items-center justify-center rounded-xl p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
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
                className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary inline-flex cursor-pointer items-center justify-center rounded-xl p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </article>

        {/* CARA TRASERA: Detalle completo de estados y pendientes */}
        <article
          aria-hidden={!isFlipped}
          className={cn(
            "patient-flip-face patient-flip-back patient-flip-card-surface border-primary-border bg-surface absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border p-4",
            !isFlipped && "pointer-events-none",
          )}
        >
          {/* Cabecera trasera con botón Volver */}
          <div className="border-border flex items-center justify-between gap-2 border-b pb-2.5">
            <div className="min-w-0">
              <div className="text-foreground truncate text-sm font-bold">
                {fullName}
              </div>
              <div className="text-muted-foreground text-[11px] tabular-nums">
                {patient.bedNumber} · DNI {patient.dni}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsFlipped(false)}
              aria-label={`Volver al frente de la tarjeta de ${fullName}`}
              className="border-border bg-muted text-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <RotateCcw className="h-3 w-3 shrink-0" strokeWidth={2} />
              <span>Volver</span>
            </button>
          </div>

          {/* Progreso + lista detallada de pendientes */}
          <div className="flex flex-1 flex-col gap-2 overflow-hidden py-2.5">
            {totalTasks > 0 ? (
              <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
                {tasks.map((task) => {
                  const variant =
                    task.status === "pending"
                      ? "pending"
                      : task.status === "in_progress"
                        ? "progress"
                        : "done";
                  const label =
                    task.status === "pending"
                      ? "Pendiente"
                      : task.status === "in_progress"
                        ? "En proceso"
                        : "Finalizado";

                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onInspect(patient.id)}
                      className="border-border bg-card hover:border-primary-border hover:bg-card-hover flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-foreground truncate text-xs font-semibold">
                          {task.title}
                        </div>
                        <div className="text-muted-foreground text-[11px] tabular-nums">
                          {formatDateDMY(task.scheduledDate)}
                        </div>
                      </div>
                      <Badge
                        variant={variant}
                        className="shrink-0 px-2 py-0.5 text-[10px]"
                      >
                        {task.status === "pending" ? (
                          <Hourglass
                            className="h-2.5 w-2.5"
                            strokeWidth={2.25}
                          />
                        ) : task.status === "in_progress" ? (
                          <Activity
                            className="h-2.5 w-2.5"
                            strokeWidth={2.25}
                          />
                        ) : (
                          <CheckCircle2
                            className="h-2.5 w-2.5"
                            strokeWidth={2.25}
                          />
                        )}
                        <span>{label}</span>
                      </Badge>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <ClipboardCheck
                  className="text-muted-foreground/50 mb-1.5 h-6 w-6"
                  strokeWidth={1.75}
                />
                <div className="text-foreground text-xs font-semibold">
                  Sin pendientes registrados
                </div>
                <p className="text-muted-foreground mt-0.5 text-[11px]">
                  Agrega un estudio o interconsulta para este paciente.
                </p>
              </div>
            )}
          </div>

          {/* Pie trasero */}
          <div className="border-border flex items-center justify-end gap-2 border-t pt-2.5">
            <button
              type="button"
              onClick={() => onAddPending(patient.id)}
              className="border-border bg-muted text-muted-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>Pendiente</span>
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
