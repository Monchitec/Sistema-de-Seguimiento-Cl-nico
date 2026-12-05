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
          "border-border bg-muted hover:border-primary hover:bg-primary-soft/40 focus-visible:ring-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed text-center transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60",
          compact ? "px-3 py-2.5 text-xs" : "px-4 py-3.5 text-xs",
          isDragging && "border-primary bg-primary-soft/60",
        )}
      >
        {isProcessing ? (
          <>
            <Loader2
              className="text-primary h-4 w-4 animate-spin"
              strokeWidth={2}
            />
            <span className="text-foreground font-semibold">
              Procesando archivos...
            </span>
          </>
        ) : (
          <>
            <Paperclip
              className="text-primary h-4 w-4 shrink-0"
              strokeWidth={1.75}
            />
            <span className="text-foreground font-semibold">
              Adjuntar imagen (RX/foto) o PDF
            </span>
            {!compact ? (
              <span className="text-muted-foreground hidden sm:inline">
                · o arrastra aquí
              </span>
            ) : null}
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
        <ul className="space-y-1.5">
          {items.map(({ meta }) => (
            <li
              key={meta.id}
              className="border-border bg-card space-y-1.5 rounded-xl border px-2.5 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {meta.kind === "pdf" ? (
                    <FileText
                      className="text-primary h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <FileImage
                      className="text-primary h-4 w-4 shrink-0"
                      strokeWidth={1.75}
                    />
                  )}
                  <span className="text-foreground truncate font-medium">
                    {meta.name}
                  </span>
                  <span className="text-muted-foreground shrink-0 tabular-nums">
                    {formatFileSize(meta.size)}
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
                  className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert cursor-pointer rounded-lg p-1 transition-colors"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>

              {allowCustomLabel ? (
                <Input
                  type="text"
                  value={meta.label ?? ""}
                  onChange={(event) =>
                    handleLabelChange(meta.id, event.target.value)
                  }
                  placeholder="Nombre del estudio/archivo (ej. Tomografía cerebral)"
                  aria-label={`Nombre personalizado para ${meta.name}`}
                  className="bg-muted/50 py-1 text-xs"
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
