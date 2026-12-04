"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Contrast,
  Download,
  ExternalLink,
  FileImage,
  FileText,
  Loader2,
  Phone,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Modal } from "@/components/shared/ui/Modal";
import { formatFileSize } from "@/lib/attachmentProcessing";
import { getAttachmentBlob } from "@/lib/attachmentStorage";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import type { Patient } from "@/types/patient";
import type { PendingAttachment, PendingTask } from "@/types/pending";

export interface PatientAttachmentsModalProps {
  patient: Patient | null;
  tasks: PendingTask[];
  initialAttachmentId?: string | null;
  onClose: () => void;
  onRemoveAttachment: (taskId: string, attachmentId: string) => void;
}

interface AttachmentEntry {
  task: PendingTask;
  attachment: PendingAttachment;
}

interface LoadedBlobState {
  attachmentId: string;
  url: string | null;
  missing: boolean;
}

interface AttachmentStageProps {
  entry: AttachmentEntry;
  onRemoveAttachment: (taskId: string, attachmentId: string) => void;
}

function AttachmentStage({ entry, onRemoveAttachment }: AttachmentStageProps) {
  const { task, attachment } = entry;
  const [loadedState, setLoadedState] = useState<LoadedBlobState | null>(null);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [invertColors, setInvertColors] = useState(false);

  useEffect(() => {
    if (attachment.staticUrl) {
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    async function loadBlob() {
      const blob = await getAttachmentBlob(attachment.id);
      if (cancelled) return;
      if (!blob) {
        setLoadedState({
          attachmentId: attachment.id,
          url: null,
          missing: true,
        });
        return;
      }
      createdUrl = URL.createObjectURL(blob);
      setLoadedState({
        attachmentId: attachment.id,
        url: createdUrl,
        missing: false,
      });
    }

    void loadBlob();

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [attachment.id, attachment.staticUrl]);

  const isLoading = attachment.staticUrl
    ? false
    : loadedState?.attachmentId !== attachment.id;
  const objectUrl = attachment.staticUrl
    ? attachment.staticUrl
    : !isLoading && loadedState
      ? loadedState.url
      : null;
  const isMissing = attachment.staticUrl
    ? false
    : !isLoading && Boolean(loadedState?.missing);

  const isImage = attachment.kind === "image";

  function handleDownload() {
    if (!objectUrl) return;
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = attachment.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleOpenNewTab() {
    if (!objectUrl) return;
    window.open(objectUrl, "_blank", "noopener,noreferrer");
  }

  function handleZoomOut() {
    setZoomPercent((prev) => Math.max(50, prev - 25));
  }

  function handleZoomIn() {
    setZoomPercent((prev) => Math.min(300, prev + 25));
  }

  function handleResetView() {
    setZoomPercent(100);
    setRotationDeg(0);
    setInvertColors(false);
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {/* Barra superior de información y controles */}
      <div className="border-border bg-muted flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-foreground truncate text-xs font-bold sm:text-sm">
              {attachment.name}
            </span>
            <Badge
              variant={
                attachment.kind === "pdf"
                  ? "neutral"
                  : attachment.compressed
                    ? "primary"
                    : "done"
              }
              className="px-1.5 py-0 text-[10px]"
            >
              {attachment.kind === "pdf"
                ? "PDF"
                : attachment.compressed
                  ? "WebP"
                  : "Original"}
            </Badge>
          </div>
          <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
            <span>{task.title}</span>
            <span>·</span>
            <span>{formatDateDMY(task.scheduledDate)}</span>
            <span>·</span>
            <span>{formatFileSize(attachment.size)}</span>
            {attachment.width && attachment.height ? (
              <>
                <span>·</span>
                <span>
                  {attachment.width}×{attachment.height}px
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {isImage && objectUrl ? (
            <>
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoomPercent <= 50}
                title="Alejar"
                aria-label="Alejar imagen"
                className="border-border bg-card text-foreground hover:bg-card-hover inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <span className="text-foreground min-w-[3rem] text-center text-xs font-semibold tabular-nums">
                {zoomPercent}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoomPercent >= 300}
                title="Acercar"
                aria-label="Acercar imagen"
                className="border-border bg-card text-foreground hover:bg-card-hover inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                title="Restablecer vista"
                aria-label="Restablecer zoom y rotación"
                className="border-border bg-card text-foreground hover:bg-card-hover inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">100%</span>
              </button>
              <button
                type="button"
                onClick={() => setRotationDeg((prev) => (prev + 90) % 360)}
                title="Rotar 90°"
                aria-label="Rotar imagen 90 grados"
                className="border-border bg-card text-foreground hover:bg-card-hover inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors"
              >
                <RotateCw className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-pressed={invertColors}
                onClick={() => setInvertColors((prev) => !prev)}
                title="Invertir escala (útil en radiografías)"
                className={cn(
                  "inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors",
                  invertColors
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-card-hover",
                )}
              >
                <Contrast className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Invertir</span>
              </button>
            </>
          ) : null}

          {objectUrl ? (
            <>
              <button
                type="button"
                onClick={handleDownload}
                title="Descargar archivo"
                aria-label="Descargar archivo"
                className="border-border bg-card text-foreground hover:bg-card-hover inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Descargar</span>
              </button>
              <button
                type="button"
                onClick={handleOpenNewTab}
                title="Abrir en pestaña nueva"
                aria-label="Abrir en pestaña nueva"
                className="border-border bg-card text-foreground hover:bg-card-hover inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </>
          ) : null}

          <button
            type="button"
            onClick={() => onRemoveAttachment(task.id, attachment.id)}
            title="Eliminar archivo adjunto"
            aria-label={`Eliminar ${attachment.name}`}
            className="border-status-alert-border bg-status-alert-soft text-status-alert hover:bg-status-alert hover:text-status-alert-foreground inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Área de visualización */}
      {isLoading ? (
        <div className="border-border bg-muted flex h-[56vh] items-center justify-center rounded-xl border">
          <div className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
            <Loader2 className="text-primary h-4 w-4 animate-spin" />
            <span>Cargando archivo...</span>
          </div>
        </div>
      ) : isMissing || !objectUrl ? (
        <div className="border-border bg-muted flex h-[56vh] flex-col items-center justify-center gap-3 rounded-xl border p-6 text-center">
          <p className="text-foreground text-sm font-semibold">
            El archivo binario ya no está disponible en este navegador.
          </p>
          <p className="text-muted-foreground max-w-md text-xs">
            Esto ocurre si se limpiaron los datos del navegador o si el registro
            se cargó en otro dispositivo sin respaldo en la nube.
          </p>
          <button
            type="button"
            onClick={() => onRemoveAttachment(task.id, attachment.id)}
            className="border-status-alert-border bg-status-alert-soft text-status-alert inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Quitar referencia</span>
          </button>
        </div>
      ) : isImage ? (
        <div className="border-border flex h-[60vh] items-center justify-center overflow-auto rounded-xl border bg-slate-950 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={objectUrl}
            alt={`${attachment.name} — ${task.title}`}
            style={{
              width: zoomPercent === 100 ? "auto" : `${zoomPercent}%`,
              maxWidth: zoomPercent === 100 ? "100%" : "none",
              maxHeight: zoomPercent === 100 ? "100%" : "none",
              transform: `rotate(${rotationDeg}deg)`,
              filter: invertColors ? "invert(1)" : undefined,
            }}
            className="rounded object-contain transition-transform duration-200 select-none"
          />
        </div>
      ) : (
        <iframe
          src={objectUrl}
          title={attachment.name}
          className="border-border h-[62vh] w-full rounded-xl border bg-white"
        />
      )}
    </div>
  );
}

export function PatientAttachmentsModal({
  patient,
  tasks,
  initialAttachmentId,
  onClose,
  onRemoveAttachment,
}: PatientAttachmentsModalProps) {
  const entries = useMemo<AttachmentEntry[]>(() => {
    const list: AttachmentEntry[] = [];
    for (const task of tasks) {
      for (const attachment of task.attachments ?? []) {
        list.push({ task, attachment });
      }
    }
    return list;
  }, [tasks]);

  const [selectedAttachmentId, setSelectedAttachmentId] = useState<
    string | null
  >(() => initialAttachmentId ?? null);

  if (!patient) return null;

  const activeEntry =
    entries.find((item) => item.attachment.id === selectedAttachmentId) ??
    entries.find((item) => item.attachment.id === initialAttachmentId) ??
    entries[0] ??
    null;

  const totalLabel =
    entries.length === 1
      ? "1 archivo adjunto"
      : `${entries.length} archivos adjuntos`;

  return (
    <Modal
      open={Boolean(patient)}
      onClose={onClose}
      size="5xl"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <Search className="text-primary h-5 w-5 shrink-0" strokeWidth={2} />
          <span>
            Imágenes y Documentos · {patient.firstName} {patient.lastName}
          </span>
          <Badge variant="primary">{patient.bedNumber}</Badge>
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
          <span>{totalLabel}</span>
        </div>
      }
    >
      {entries.length === 0 || !activeEntry ? (
        <EmptyState
          icon={<Search className="h-6 w-6" strokeWidth={1.75} />}
          title="Sin archivos adjuntos"
          description="Puedes adjuntar radiografías, fotos o PDFs al crear un pendiente o desde el detalle del paciente."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
          {/* Lista lateral de adjuntos */}
          <div className="space-y-2 lg:max-h-[68vh] lg:overflow-y-auto lg:pr-1">
            {entries.map(({ task, attachment }) => {
              const isActive = activeEntry.attachment.id === attachment.id;
              return (
                <button
                  key={attachment.id}
                  type="button"
                  onClick={() => setSelectedAttachmentId(attachment.id)}
                  className={cn(
                    "focus-visible:ring-primary flex w-full cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none",
                    isActive
                      ? "border-primary bg-primary-soft"
                      : "border-border bg-card hover:bg-card-hover",
                  )}
                >
                  <div className="border-border bg-muted mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border">
                    {attachment.kind === "pdf" ? (
                      <FileText
                        className="text-primary h-4 w-4"
                        strokeWidth={1.75}
                      />
                    ) : (
                      <FileImage
                        className="text-primary h-4 w-4"
                        strokeWidth={1.75}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-foreground truncate text-xs font-bold">
                      {attachment.name}
                    </div>
                    <div className="text-muted-foreground mt-0.5 truncate text-[11px]">
                      {task.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums">
                      <span className="text-muted-foreground">
                        {formatDateDMY(task.scheduledDate)}
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground">
                        {formatFileSize(attachment.size)}
                      </span>
                      <Badge
                        variant={
                          attachment.kind === "pdf"
                            ? "neutral"
                            : attachment.compressed
                              ? "primary"
                              : "done"
                        }
                        className="px-1.5 py-0 text-[10px]"
                      >
                        {attachment.kind === "pdf"
                          ? "PDF"
                          : attachment.compressed
                            ? "WebP"
                            : "Original"}
                      </Badge>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Visor principal */}
          <AttachmentStage
            key={activeEntry.attachment.id}
            entry={activeEntry}
            onRemoveAttachment={onRemoveAttachment}
          />
        </div>
      )}
    </Modal>
  );
}
