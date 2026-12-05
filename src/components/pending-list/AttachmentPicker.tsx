"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  Check,
  FileImage,
  FileText,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Input } from "@/components/shared/ui/Input";
import {
  formatFileSize,
  processAttachmentFile,
} from "@/lib/attachmentProcessing";
import type { ProcessedAttachment } from "@/lib/attachmentProcessing";
import { cn } from "@/lib/cn";

const QUICK_STUDY_LABELS: readonly string[] = [
  "RX Tórax",
  "TAC Cerebral",
  "Ecografía",
  "Resonancia",
  "Laboratorio",
];

export interface AttachmentPickerProps {
  items: ProcessedAttachment[];
  onChange: (next: ProcessedAttachment[]) => void;
  compact?: boolean;
  allowCustomLabel?: boolean;
}

export function AttachmentPicker({
  items,
  onChange,
  compact = false,
  allowCustomLabel = false,
}: AttachmentPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [keepOriginalQuality, setKeepOriginalQuality] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setIsProcessing(true);
    setErrorMessage(null);

    const processed: ProcessedAttachment[] = [];
    const errors: string[] = [];

    for (const file of files) {
      try {
        const result = await processAttachmentFile(file, {
          keepOriginalQuality,
        });
        processed.push(result);
      } catch (err) {
        errors.push(
          err instanceof Error
            ? err.message
            : `No se pudo procesar "${file.name}".`,
        );
      }
    }

    if (processed.length > 0) {
      const nextUrls: Record<string, string> = {};
      for (const item of processed) {
        if (item.meta.kind === "image") {
          nextUrls[item.meta.id] = URL.createObjectURL(item.blob);
        }
      }
      if (Object.keys(nextUrls).length > 0) {
        setPreviewUrls((prev) => ({ ...prev, ...nextUrls }));
      }
      onChange([...items, ...processed]);
    }
    if (errors.length > 0) {
      setErrorMessage(errors.join(" "));
    }
    setIsProcessing(false);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    void handleFiles(event.target.files);
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave() {
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setIsDragging(false);
    void handleFiles(event.dataTransfer.files);
  }

  function handleRemove(attachmentId: string) {
    const url = previewUrls[attachmentId];
    if (url) {
      URL.revokeObjectURL(url);
      setPreviewUrls((prev) => {
        const next = { ...prev };
        delete next[attachmentId];
        return next;
      });
    }
    onChange(items.filter((item) => item.meta.id !== attachmentId));
  }

  function handleLabelChange(attachmentId: string, label: string) {
    onChange(
      items.map((item) =>
        item.meta.id === attachmentId
          ? {
              ...item,
              meta: {
                ...item.meta,
                label,
              },
            }
          : item,
      ),
    );
  }

  return (
    <div className="space-y-2.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        multiple
        onChange={handleInputChange}
        className="hidden"
      />

      <button
        type="button"
        disabled={isProcessing}
        onClick={() => inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "border-border bg-card hover:border-primary hover:bg-primary-soft/40 focus-visible:ring-primary flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-center transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60",
          compact ? "px-3 py-3 text-xs" : "px-4 py-4 text-xs",
          isDragging && "border-primary bg-primary-soft/60",
        )}
      >
        {isProcessing ? (
          <div className="flex items-center gap-2">
            <Loader2
              className="text-primary h-4 w-4 animate-spin"
              strokeWidth={2}
            />
            <span className="text-foreground font-semibold">
              Procesando archivos...
            </span>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Paperclip
                className="text-primary h-4 w-4 shrink-0"
                strokeWidth={1.85}
              />
              <span className="text-foreground font-semibold">
                {allowCustomLabel
                  ? "Paso 1 · Selecciona o arrastra una imagen (RX, TAC, foto) o PDF"
                  : "Adjuntar imagen (RX/foto) o PDF"}
              </span>
            </div>
            <span className="text-muted-foreground text-[11px]">
              {allowCustomLabel
                ? "Formatos compatibles: JPG, PNG, WebP o PDF"
                : "o arrastra aquí"}
            </span>
          </>
        )}
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          role="checkbox"
          aria-checked={keepOriginalQuality}
          onClick={() => setKeepOriginalQuality((prev) => !prev)}
          className="text-foreground focus-visible:ring-primary inline-flex cursor-pointer items-center gap-2 rounded-lg text-left text-xs font-medium focus-visible:ring-2 focus-visible:outline-none"
        >
          <span
            className={cn(
              "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
              keepOriginalQuality
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card",
            )}
          >
            {keepOriginalQuality ? (
              <Check className="h-3 w-3" strokeWidth={2.5} />
            ) : null}
          </span>
          <span>Calidad original (sin comprimir)</span>
        </button>

        <span className="text-muted-foreground text-[11px]">
          {keepOriginalQuality
            ? "Mantiene resolución exacta del archivo"
            : "Optimización automática 2048px WebP"}
        </span>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="border-status-alert-border bg-status-alert-soft text-status-alert rounded-xl border px-3 py-2 text-xs font-medium"
        >
          {errorMessage}
        </div>
      ) : null}

      {items.length > 0 ? (
        <ul className="space-y-2.5">
          {items.map(({ meta }, index) => {
            const labelValue = meta.label ?? "";
            const hasValidLabel = Boolean(labelValue.trim());
            const previewUrl = previewUrls[meta.id];

            return (
              <li
                key={meta.id}
                className={cn(
                  "bg-card space-y-2.5 rounded-xl border p-3 text-xs shadow-xs",
                  allowCustomLabel && !hasValidLabel
                    ? "border-primary-border"
                    : "border-border",
                )}
              >
                <div className="flex items-start gap-3">
                  {/* Miniatura de imagen o ícono PDF */}
                  {meta.kind === "image" && previewUrl ? (
                    <div className="border-border bg-slate-950 h-14 w-14 shrink-0 overflow-hidden rounded-lg border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt={meta.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="border-border bg-muted flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border">
                      {meta.kind === "pdf" ? (
                        <FileText
                          className="text-primary h-5 w-5"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <FileImage
                          className="text-primary h-5 w-5"
                          strokeWidth={1.75}
                        />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="text-muted-foreground truncate text-[11px] font-medium">
                          Archivo: {meta.name} · {formatFileSize(meta.size)}
                        </span>
                        {meta.kind === "pdf" ? (
                          <Badge
                            variant="neutral"
                            className="shrink-0 px-1.5 py-0 text-[10px]"
                          >
                            PDF
                          </Badge>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(meta.id)}
                        aria-label={`Quitar ${meta.name}`}
                        className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert shrink-0 cursor-pointer rounded-lg p-1 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                    </div>

                    {allowCustomLabel ? (
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <label
                            htmlFor={`att-label-${meta.id}`}
                            className="text-foreground text-xs font-bold"
                          >
                            Paso 2 · Nombre del estudio o imagen
                          </label>
                          <Badge
                            variant={hasValidLabel ? "done" : "alert"}
                            className="px-2 py-0 text-[10px]"
                          >
                            {hasValidLabel ? "Nombre listo" : "Obligatorio *"}
                          </Badge>
                        </div>

                        <Input
                          id={`att-label-${meta.id}`}
                          type="text"
                          required
                          autoFocus={index === 0 && !hasValidLabel}
                          value={labelValue}
                          onChange={(event) =>
                            handleLabelChange(meta.id, event.target.value)
                          }
                          placeholder="Ej. Tomografía cerebral, RX de tórax AP..."
                          aria-label={`Nombre obligatorio para ${meta.name}`}
                          className={cn(
                            "bg-muted/40 py-1.5 text-xs font-medium",
                            !hasValidLabel && "border-primary/60",
                          )}
                        />

                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-muted-foreground text-[10px]">
                            Sugerencias:
                          </span>
                          {QUICK_STUDY_LABELS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => handleLabelChange(meta.id, preset)}
                              className={cn(
                                "cursor-pointer rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-colors",
                                labelValue.trim() === preset
                                  ? "border-primary bg-primary-soft text-primary"
                                  : "border-border bg-muted text-muted-foreground hover:text-foreground",
                              )}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
