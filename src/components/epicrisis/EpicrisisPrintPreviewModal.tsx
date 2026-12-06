"use client";

import { useMemo, useState } from "react";
import { FileCheck2, Printer } from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { Modal } from "@/components/shared/ui/Modal";
import { cn } from "@/lib/cn";
import {
  generateEpicrisisPrintableHtml,
  printEpicrisisHtml,
  type EpicrisisPrintScope,
} from "@/lib/epicrisisPrint";
import { getPatientFullName } from "@/lib/patient";
import type { EpicrisisRecord } from "@/types/epicrisis";
import type { Patient } from "@/types/patient";

export interface EpicrisisPrintPreviewModalProps {
  open: boolean;
  patient: Patient;
  record: EpicrisisRecord;
  initialScope: EpicrisisPrintScope;
  onClose: () => void;
}

const SCOPE_OPTIONS: readonly { id: EpicrisisPrintScope; label: string }[] = [
  { id: "sheet1", label: "Historia Clínica" },
  { id: "sheet2", label: "Epicrisis" },
  { id: "both", label: "Ambas hojas" },
];

export function EpicrisisPrintPreviewModal({
  open,
  patient,
  record,
  initialScope,
  onClose,
}: EpicrisisPrintPreviewModalProps) {
  const [scope, setScope] = useState<EpicrisisPrintScope>(initialScope);
  const fullName = getPatientFullName(patient);

  const previewHtml = useMemo(() => {
    if (!open) return "";
    return generateEpicrisisPrintableHtml(patient, record, {
      previewMode: true,
      sheets: scope,
    });
  }, [open, patient, record, scope]);

  function handlePrintOrExportPdf() {
    const printHtml = generateEpicrisisPrintableHtml(patient, record, {
      previewMode: false,
      sheets: scope,
    });
    printEpicrisisHtml(printHtml);
  }

  const titleLabel =
    scope === "sheet1"
      ? "Vista Previa · Historia Clínica (1 Hoja A4)"
      : scope === "sheet2"
        ? "Vista Previa · Epicrisis (1 Hoja A4)"
        : "Vista Previa · Historia Clínica y Epicrisis (2 Hojas A4)";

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
          <span className="text-muted-foreground text-xs">
            En el cuadro de impresión elige{" "}
            <strong className="text-foreground">Guardar como PDF</strong> (A4,
            vertical) o envía directo a tu impresora.
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Volver a editar
            </Button>
            <Button size="sm" onClick={handlePrintOrExportPdf}>
              <Printer className="h-4 w-4" strokeWidth={1.85} />
              <span>Imprimir / Descargar PDF</span>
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
