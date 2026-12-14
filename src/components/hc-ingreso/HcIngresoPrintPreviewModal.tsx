"use client";

import { useMemo, useState } from "react";
import { FileCheck2, FileDown, Printer } from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { Modal } from "@/components/shared/ui/Modal";
import { cn } from "@/lib/cn";
import {
  generateHcIngresoPrintableHtml,
  printHcIngresoHtml,
} from "@/lib/hcIngresoPrint";
import {
  exportHcIngresoToWord,
  type HcExportScope,
} from "@/lib/hcIngresoWordExport";
import { getPatientFullName } from "@/lib/patient";
import type { HcIngresoRecord } from "@/types/hcIngreso";
import type { Patient } from "@/types/patient";

export interface HcIngresoPrintPreviewModalProps {
  open: boolean;
  patient: Patient;
  record: HcIngresoRecord;
  initialScope: HcExportScope;
  onClose: () => void;
}

const SCOPE_OPTIONS: readonly { id: HcExportScope; label: string }[] = [
  { id: "hc", label: "HCL de Ingreso" },
  { id: "nota", label: "Nota de Ingreso" },
  { id: "both", label: "Ambas hojas" },
];

export function HcIngresoPrintPreviewModal({
  open,
  patient,
  record,
  initialScope,
  onClose,
}: HcIngresoPrintPreviewModalProps) {
  const [scope, setScope] = useState<HcExportScope>(initialScope);
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [includeImages, setIncludeImages] = useState(true);
  const hasAttachedImages = record.auxiliaryImages.some((img) =>
    Boolean(img.imageDataUrl),
  );
  const fullName = getPatientFullName(patient);

  const previewHtml = useMemo(() => {
    if (!open) return "";
    return generateHcIngresoPrintableHtml(patient, record, {
      previewMode: true,
      scope,
      includeImages,
    });
  }, [open, patient, record, scope, includeImages]);

  function handlePrintOrExportPdf() {
    const printHtml = generateHcIngresoPrintableHtml(patient, record, {
      previewMode: false,
      scope,
      includeImages,
    });
    printHcIngresoHtml(printHtml);
  }

  async function handleExportWord() {
    if (isExportingWord) return;
    setIsExportingWord(true);
    try {
      await exportHcIngresoToWord(patient, record, scope, includeImages);
    } finally {
      setIsExportingWord(false);
    }
  }

  const titleLabel =
    scope === "hc"
      ? "Vista Previa · HCL de Ingreso"
      : scope === "nota"
        ? "Vista Previa · Nota de Ingreso"
        : "Vista Previa · HCL de Ingreso y Nota de Ingreso";

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="5xl"
      title={
        <div className="flex flex-wrap items-center justify-between gap-2 pr-2">
          <div className="flex items-center gap-2">
            <FileCheck2
              className="text-primary h-4 w-4 shrink-0"
              strokeWidth={1.85}
            />
            <span>{titleLabel}</span>
          </div>

          <div
            role="group"
            aria-label="Seleccionar hojas a exportar"
            className="border-border bg-muted inline-flex items-center gap-1 rounded-xl border p-1"
          >
            {SCOPE_OPTIONS.map((option) => {
              const active = scope === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScope(option.id)}
                  className={cn(
                    "focus-visible:ring-primary cursor-pointer rounded-lg px-2.5 py-1 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none",
                    active
                      ? "bg-card text-primary font-semibold shadow-2xs"
                      : "text-muted-foreground hover:text-foreground font-medium",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      }
      subtitle={`Paciente: ${fullName} · HCL ${patient.dni} · ${patient.bedNumber}`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-muted-foreground text-xs">
              Exporta un archivo editable{" "}
              <strong className="text-foreground">Microsoft Word (.docx)</strong>{" "}
              o imprime / guarda en formato PDF (A4).
            </span>
            {hasAttachedImages ? (
              <label className="text-foreground inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium select-none">
                <input
                  type="checkbox"
                  checked={includeImages}
                  onChange={(e) => setIncludeImages(e.target.checked)}
                  className="accent-primary h-3.5 w-3.5 rounded"
                />
                <span>Incluir imágenes</span>
              </label>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Volver a editar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePrintOrExportPdf}
            >
              <Printer className="h-4 w-4" strokeWidth={1.85} />
              <span>Imprimir / PDF</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isExportingWord}
              onClick={() => void handleExportWord()}
            >
              <FileDown className="h-4 w-4" strokeWidth={1.85} />
              <span>
                {isExportingWord ? "Generando..." : "Descargar Word (.docx)"}
              </span>
            </Button>
          </div>
        </div>
      }
    >
      <div className="border-border bg-muted overflow-hidden rounded-xl border">
        <iframe
          title={`Vista previa ${titleLabel} de ${fullName}`}
          srcDoc={previewHtml}
          className="h-[68vh] w-full border-0"
        />
      </div>
    </Modal>
  );
}
