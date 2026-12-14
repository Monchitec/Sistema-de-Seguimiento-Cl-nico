"use client";

import { useState } from "react";
import {
  CalendarDays,
  Check,
  MessageSquareText,
  Paperclip,
  Pencil,
  Trash2,
} from "lucide-react";
import { AttachmentPicker } from "@/components/pending-list/AttachmentPicker";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { ConfirmDeleteModal } from "@/components/shared/ui/ConfirmDeleteModal";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { persistProcessedAttachments } from "@/lib/attachmentProcessing";
import type { ProcessedAttachment } from "@/lib/attachmentProcessing";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import {
  getPendingStatusLabel,
  isCompletedStepChecked,
  isCompletedStepEnabled,
  isInProgressStepChecked,
  isInProgressStepEnabled,
  isPendingStepChecked,
} from "@/lib/workflow";
import type {
  PendingAttachment,
  PendingStatus,
  PendingTask,
  TaskStatusNote,
} from "@/types/pending";

function readStatusNote(
  entry?: TaskStatusNote | string,
): { text: string; updatedAt?: string } | null {
  if (!entry) return null;
  if (typeof entry === "string") {
    const clean = entry.trim();
    return clean ? { text: clean } : null;
  }
  const clean = entry.text.trim();
  return clean ? { text: clean, updatedAt: entry.updatedAt } : null;
}

const NOTE_STATUSES: readonly {
  key: PendingStatus;
  label: string;
  activeClass: string;
  dotClass: string;
}[] = [
    {
      key: "pending",
      label: "Pendiente",
      activeClass:
        "border-status-pending-border bg-status-pending-soft text-status-pending",
      dotClass: "bg-status-pending",
    },
    {
      key: "in_progress",
      label: "En proceso",
      activeClass:
        "border-status-progress-border bg-status-progress-soft text-status-progress",
      dotClass: "bg-status-progress",
    },
    {
      key: "completed",
      label: "Finalizado",
      activeClass:
        "border-status-done-border bg-status-done-soft text-status-done",
      dotClass: "bg-status-done",
    },
  ];

export interface WorkflowStepChecksProps {
  task: PendingTask;
  hideStepper?: boolean;
  onTogglePending: (taskId: string) => void;
  onToggleInProgress: (taskId: string) => void;
  onToggleCompleted: (taskId: string) => void;
  onDeleteTask?: (taskId: string) => void;
  onAddAttachments?: (taskId: string, attachments: PendingAttachment[]) => void;
  onUpdateStatusNote?: (
    taskId: string,
    status: PendingStatus,
    note: string,
  ) => void;
}

export function WorkflowStepChecks({
  task,
  hideStepper = false,
  onTogglePending,
  onToggleInProgress,
  onToggleCompleted,
  onDeleteTask,
  onAddAttachments,
  onUpdateStatusNote,
}: WorkflowStepChecksProps) {
  const [isAttachOpen, setIsAttachOpen] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<ProcessedAttachment[]>([]);
  const [isSavingAttachments, setIsSavingAttachments] = useState(false);
  const { updatePending } = usePendingStore();
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDate, setEditDate] = useState(task.scheduledDate);
  const [activeNoteStatus, setActiveNoteStatus] = useState<PendingStatus>(
    task.status,
  );
  const [draftNote, setDraftNote] = useState("");

  const pendingChecked = isPendingStepChecked(task);
  const progressEnabled = isInProgressStepEnabled(task);
  const progressChecked = isInProgressStepChecked(task);
  const completedEnabled = isCompletedStepEnabled(task);
  const completedChecked = isCompletedStepChecked(task);
  const formattedDate = formatDateDMY(task.scheduledDate);

  const isPhasePending = task.status === "pending";
  const isPhaseProgress = task.status === "in_progress";
  const isPhaseCompleted = task.status === "completed";

  // Color dominante único según la fase actual (evita mezcla confusa de 3 colores simultáneos)
  const accentBarClass = isPhaseCompleted
    ? "bg-status-done"
    : isPhaseProgress
      ? "bg-status-progress"
      : "bg-status-pending";

  const connector12FillClass = isPhaseCompleted
    ? "bg-status-done"
    : isPhaseProgress
      ? "bg-status-progress"
      : "bg-status-pending";

  const connector23FillClass = isPhaseCompleted
    ? "bg-status-done"
    : "bg-status-progress";

  const step1PillClass = pendingChecked
    ? "border-status-done-border bg-status-done-soft text-status-done"
    : "border-status-pending-border bg-card text-foreground hover:bg-status-pending-soft hover:text-status-pending";

  const step1DotClass = pendingChecked
    ? "border-status-done bg-status-done text-status-done-foreground"
    : "border-status-pending-border bg-card";

  const step2PillClass = !progressEnabled
    ? "cursor-not-allowed border-border bg-muted text-muted-foreground opacity-40"
    : isPhaseProgress
      ? "cursor-pointer border-status-progress-border bg-status-progress-soft text-status-progress"
      : isPhaseCompleted
        ? "cursor-pointer border-border bg-muted text-muted-foreground hover:text-foreground"
        : "cursor-pointer border-status-progress-border bg-card text-foreground hover:bg-status-progress-soft hover:text-status-progress";

  const step2DotClass = !progressEnabled
    ? "border-border bg-card"
    : isPhaseProgress
      ? "border-status-progress bg-status-progress text-status-progress-foreground"
      : isPhaseCompleted
        ? "border-status-done bg-status-done text-status-done-foreground"
        : "border-status-progress-border bg-card";

  const step3PillClass = !completedEnabled
    ? "cursor-not-allowed border-border bg-muted text-muted-foreground opacity-40"
    : isPhaseCompleted
      ? "cursor-pointer border-status-done-border bg-status-done-soft text-status-done"
      : "cursor-pointer border-status-done-border bg-card text-foreground hover:bg-status-done-soft hover:text-status-done";

  const step3DotClass = !completedEnabled
    ? "border-border bg-card"
    : isPhaseCompleted
      ? "border-status-done bg-status-done text-status-done-foreground"
      : "border-status-done-border bg-card";

  const statusNotes = task.statusNotes ?? {};
  const savedActiveNoteObj = readStatusNote(statusNotes[activeNoteStatus]);
  const savedActiveNote = savedActiveNoteObj?.text ?? "";
  const hasNoteChanges = draftNote.trim() !== savedActiveNote.trim();

  function handleOpenNoteEditor(targetStatus: PendingStatus) {
    setActiveNoteStatus(targetStatus);
    setDraftNote(readStatusNote(statusNotes[targetStatus])?.text ?? "");
    setIsNoteOpen(true);
    setIsAttachOpen(false);
  }

  function renderStatusNoteTrigger(
    statusKey: PendingStatus,
    activeChipClass: string,
  ) {
    if (!onUpdateStatusNote) return null;
    const savedObj = readStatusNote(statusNotes[statusKey]);

    if (savedObj) {
      return (
        <button
          type="button"
          onClick={() => handleOpenNoteEditor(statusKey)}
          title={`${savedObj.text}${savedObj.updatedAt ? ` (${savedObj.updatedAt})` : ""}`}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold transition-all hover:opacity-85",
            activeChipClass,
          )}
        >
          <MessageSquareText className="h-3 w-3 shrink-0" strokeWidth={2.1} />
          <span>Nota</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => handleOpenNoteEditor(statusKey)}
        title={`Agregar nota en ${getPendingStatusLabel(statusKey)}`}
        className="text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground inline-flex cursor-pointer items-center gap-1 rounded-md border border-transparent px-1.5 py-0.5 text-[10px] font-medium transition-colors"
      >
        <MessageSquareText
          className="h-2.5 w-2.5 shrink-0"
          strokeWidth={1.75}
        />
        <span>+ Nota</span>
      </button>
    );
  }

  function handleSelectNoteStatus(nextStatus: PendingStatus) {
    setActiveNoteStatus(nextStatus);
    setDraftNote(readStatusNote(statusNotes[nextStatus])?.text ?? "");
  }

  function handleSaveStatusNote() {
    if (!onUpdateStatusNote) return;
    onUpdateStatusNote(task.id, activeNoteStatus, draftNote);
    setIsNoteOpen(false);
  }

  function handleDeleteStatusNote() {
    if (!onUpdateStatusNote) return;
    onUpdateStatusNote(task.id, activeNoteStatus, "");
    setDraftNote("");
    setIsNoteOpen(false);
  }

  async function handleSaveStagedAttachments() {
    if (!onAddAttachments || stagedFiles.length === 0 || isSavingAttachments) {
      return;
    }
    setIsSavingAttachments(true);
    try {
      const saved = await persistProcessedAttachments(stagedFiles);
      onAddAttachments(task.id, saved);
      setStagedFiles([]);
      setIsAttachOpen(false);
    } finally {
      setIsSavingAttachments(false);
    }
  }

  function handleCancelAttachments() {
    setStagedFiles([]);
    setIsAttachOpen(false);
  }

  return (
    <div className="hover:bg-card-hover relative flex transition-colors">
      {/* Barra vertical de color según estado */}
      <span
        aria-hidden="true"
        className={cn(
          "w-1.5 shrink-0 transition-colors duration-300",
          accentBarClass,
        )}
      />
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "flex flex-col gap-3 px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-4",
            hideStepper ? "py-2.5" : "py-3",
          )}
        >
          {/* Izquierda: título + fecha + adjuntos */}
          <div className="flex min-w-0 flex-1 flex-col justify-center">
            <div className="min-w-0">
              <div className="text-foreground text-sm leading-snug font-bold">
                {task.title}
              </div>
              <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{formattedDate}</span>
                </span>

                {onAddAttachments ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAttachOpen((prev) => !prev);
                      setIsNoteOpen(false);
                    }}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors",
                      isAttachOpen
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-border bg-muted text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Paperclip className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                    <span>Adjuntar</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* Separador vertical 1 */}
          {!hideStepper ? (
            <div
              aria-hidden="true"
              className="bg-border hidden h-10 w-px shrink-0 lg:block"
            />
          ) : null}

          {/* Centro + Derecha: flujo interactivo horizontal + separador + acciones */}
          <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-2.5 lg:shrink-0 lg:flex-nowrap lg:justify-end lg:border-t-0 lg:pt-0">
            {!hideStepper ? (
              <>
                <div
                  className="flex flex-wrap items-center gap-0 sm:flex-nowrap"
                  role="group"
                  aria-label={`Seguimiento de ${task.title}`}
                >
                  {/* Paso 1: Pendiente */}
                  <div className="flex flex-col items-center">
                    <button
                      type="button"
                      aria-pressed={pendingChecked}
                      onClick={() => onTogglePending(task.id)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all duration-200 active:scale-95",
                        "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                        step1PillClass,
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                          step1DotClass,
                        )}
                      >
                        {pendingChecked ? (
                          <Check
                            className="animate-step-pop h-2.5 w-2.5"
                            strokeWidth={3}
                          />
                        ) : null}
                      </span>
                      <span>Pendiente</span>
                    </button>
                  </div>

                  {/* Conector animado 1 -> 2 */}
                  <div
                    aria-hidden="true"
                    className="bg-border relative mx-1 h-0.5 w-3.5 shrink-0 overflow-hidden rounded-full sm:w-5"
                  >
                    <span
                      className={cn(
                        "block h-full rounded-full transition-all duration-300 ease-out",
                        connector12FillClass,
                        pendingChecked ? "w-full" : "w-0",
                      )}
                    />
                  </div>

              {/* Paso 2: En proceso */}
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  disabled={!progressEnabled}
                  aria-pressed={progressChecked}
                  title={
                    !progressEnabled
                      ? "Marca Pendiente primero"
                      : progressChecked
                        ? "Clic para volver a Pendiente"
                        : "Iniciar En proceso"
                  }
                  onClick={() => onToggleInProgress(task.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all duration-200 enabled:active:scale-95",
                    "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                    step2PillClass,
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                      step2DotClass,
                    )}
                  >
                    {progressChecked ? (
                      <Check
                        className="animate-step-pop h-2.5 w-2.5"
                        strokeWidth={3}
                      />
                    ) : null}
                  </span>
                  <span>En proceso</span>
                </button>
              </div>

              {/* Conector animado 2 -> 3 */}
              <div
                aria-hidden="true"
                className="bg-border relative mx-1 h-0.5 w-3.5 shrink-0 overflow-hidden rounded-full sm:w-5"
              >
                <span
                  className={cn(
                    "block h-full rounded-full transition-all duration-300 ease-out",
                    connector23FillClass,
                    progressChecked ? "w-full" : "w-0",
                  )}
                />
              </div>

              {/* Paso 3: Finalizado */}
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  disabled={!completedEnabled}
                  aria-pressed={completedChecked}
                  title={
                    !completedEnabled
                      ? "Marca En proceso primero"
                      : completedChecked
                        ? "Clic para volver a En proceso"
                        : "Marcar como Finalizado"
                  }
                  onClick={() => onToggleCompleted(task.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all duration-200 enabled:active:scale-95",
                    "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                    step3PillClass,
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                      step3DotClass,
                    )}
                  >
                    {completedChecked ? (
                      <Check
                        className="animate-step-pop h-2.5 w-2.5"
                        strokeWidth={3}
                      />
                    ) : null}
                  </span>
                  <span>Finalizado</span>
                </button>
              </div>
            </div>

            {/* Separador vertical 2 */}
            <div
              aria-hidden="true"
              className="bg-border hidden h-10 w-px shrink-0 lg:block"
            />
          </>
        ) : null}

            <div className="flex shrink-0 items-center gap-1.5">
              {onUpdateStatusNote ? (
                <button
                  type="button"
                  onClick={() => handleOpenNoteEditor(task.status)}
                  title="Notas del pendiente"
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors",
                    readStatusNote(statusNotes[task.status])
                      ? "border-primary-border bg-primary-soft text-primary"
                      : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <MessageSquareText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
                  <span>Notas</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  setEditTitle(task.title);
                  setEditDate(task.scheduledDate);
                  setIsEditOpen(true);
                }}
                title="Editar pendiente"
                aria-label={`Editar pendiente ${task.title}`}
                className="border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-primary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.85} />
              </button>

              {onDeleteTask ? (
                <button
                  type="button"
                  onClick={() => setIsConfirmDeleteOpen(true)}
                  title="Eliminar pendiente"
                  aria-label={`Eliminar pendiente ${task.title}`}
                  className="border-border bg-card text-muted-foreground hover:border-status-alert-border hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {onUpdateStatusNote ? (
          <Modal
            open={isNoteOpen}
            onClose={() => setIsNoteOpen(false)}
            size="md"
            title={
              <div className="flex flex-wrap items-center gap-2">
                <span>Nota · {task.title}</span>
                <Badge
                  variant={
                    activeNoteStatus === "completed"
                      ? "success"
                      : activeNoteStatus === "in_progress"
                        ? "progress"
                        : "pending"
                  }
                >
                  {getPendingStatusLabel(activeNoteStatus)}
                </Badge>
              </div>
            }
          >
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {NOTE_STATUSES.map((item) => {
                  const isActive = activeNoteStatus === item.key;
                  const hasSaved = Boolean(readStatusNote(statusNotes[item.key]));
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleSelectNoteStatus(item.key)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                        isActive
                          ? item.activeClass
                          : "border-border bg-muted text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn("h-1.5 w-1.5 rounded-full", item.dotClass)}
                      />
                      <span>{item.label}</span>
                      {hasSaved ? <span className="opacity-75">•</span> : null}
                    </button>
                  );
                })}
              </div>

              <textarea
                rows={4}
                value={draftNote}
                onChange={(event) => setDraftNote(event.target.value)}
                placeholder={`Escribe una nota para ${getPendingStatusLabel(activeNoteStatus)}...`}
                className="border-border bg-card text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-ring w-full rounded-xl border p-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                {savedActiveNote ? (
                  <button
                    type="button"
                    onClick={handleDeleteStatusNote}
                    className="text-status-alert hover:bg-status-alert-soft inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Eliminar nota</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsNoteOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    disabled={!hasNoteChanges}
                    title={
                      !hasNoteChanges
                        ? "Edita la nota para poder guardar"
                        : undefined
                    }
                    onClick={handleSaveStatusNote}
                  >
                    Guardar nota
                  </Button>
                </div>
              </div>
            </div>
          </Modal>
        ) : null}

        {isAttachOpen ? (
          <div className="border-border bg-muted/50 space-y-2.5 border-t px-3.5 py-3">
            <AttachmentPicker
              compact
              items={stagedFiles}
              onChange={setStagedFiles}
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancelAttachments}
                disabled={isSavingAttachments}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                disabled={stagedFiles.length === 0 || isSavingAttachments}
                onClick={() => void handleSaveStagedAttachments()}
              >
                {isSavingAttachments ? "Guardando..." : "Guardar adjuntos"}
              </Button>
            </div>
          </div>
        ) : null}

        <Modal
          open={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          size="md"
          title="Editar pendiente"
          footer={
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={!editTitle.trim()}
                onClick={() => {
                  updatePending(task.id, {
                    title: editTitle,
                    scheduledDate: editDate,
                  });
                  setIsEditOpen(false);
                }}
              >
                Guardar cambios
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            <div>
              <label className="text-muted-foreground mb-1 block text-xs font-semibold">
                Descripción del pendiente / estudio
              </label>
              <Input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Nombre del estudio o pendiente"
              />
            </div>
            <div>
              <label className="text-muted-foreground mb-1 block text-xs font-semibold">
                Fecha programada
              </label>
              <Input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
              />
            </div>
          </div>
        </Modal>

        <ConfirmDeleteModal
          open={isConfirmDeleteOpen}
          title="¿Está seguro de eliminar este pendiente?"
          description={`Se eliminará "${task.title}" y sus notas o adjuntos asociados. Esta acción no se puede deshacer.`}
          onConfirm={() => onDeleteTask?.(task.id)}
          onCancel={() => setIsConfirmDeleteOpen(false)}
        />
      </div>
    </div>
  );
}
