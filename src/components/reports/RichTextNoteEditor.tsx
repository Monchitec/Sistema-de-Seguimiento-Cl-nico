"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Bold,
  CalendarDays,
  Eraser,
  Italic,
  List,
  ListOrdered,
  Save,
  Underline,
} from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { Input } from "@/components/shared/ui/Input";
import { getTodayIsoDate } from "@/lib/dates";
import { hasVisibleHtmlText, sanitizeReportHtml } from "@/lib/sanitizeHtml";
import type { Patient } from "@/types/patient";
import type { ClinicalReport } from "@/types/report";

export interface RichTextNoteEditorProps {
  patient: Patient;
  editingReport: ClinicalReport | null;
  onSave: (payload: {
    patientId: string;
    date: string;
    contentHtml: string;
  }) => void;
  onCancelEdit: () => void;
}

function subscribeNoop(): () => void {
  return () => {};
}

let cachedTodayIso: string | null = null;
function getClientTodayIso(): string {
  if (cachedTodayIso === null) {
    cachedTodayIso = getTodayIsoDate();
  }
  return cachedTodayIso;
}

function getServerTodayIso(): string {
  return "";
}

export function RichTextNoteEditor({
  patient,
  editingReport,
  onSave,
  onCancelEdit,
}: RichTextNoteEditorProps) {
  const clientToday = useSyncExternalStore(
    subscribeNoop,
    getClientTodayIso,
    getServerTodayIso,
  );
  const editorRef = useRef<HTMLDivElement>(null);

  const [customDate, setCustomDate] = useState<string | null>(
    editingReport?.date ?? null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const effectiveDate = customDate ?? clientToday;

  useEffect(() => {
    const node = editorRef.current;
    if (!node) return;
    node.innerHTML = editingReport
      ? sanitizeReportHtml(editingReport.contentHtml)
      : "";
  }, [editingReport]);

  function applyFormatCommand(command: string) {
    const node = editorRef.current;
    if (!node) return;
    node.focus();
    document.execCommand(command, false);
  }

  function handleSave() {
    const node = editorRef.current;
    if (!node) return;
    const rawHtml = node.innerHTML;
    if (!hasVisibleHtmlText(rawHtml)) {
      setErrorMessage("Escribe una anotación antes de guardar el reporte.");
      return;
    }

    const sanitized = sanitizeReportHtml(rawHtml);
    onSave({
      patientId: patient.id,
      date: effectiveDate || getTodayIsoDate(),
      contentHtml: sanitized,
    });

    if (!editingReport) {
      node.innerHTML = "";
    }
    setErrorMessage(null);
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-foreground text-sm font-bold">
            {editingReport ? "Editando reporte" : "Nuevo reporte"}
          </span>
          {editingReport ? (
            <span className="border-primary-border bg-primary-soft text-primary rounded-full border px-2 py-0.5 text-[11px] font-semibold">
              Edición
            </span>
          ) : null}
        </div>

        <div className="relative flex shrink-0 items-center">
          <CalendarDays
            className="text-muted-foreground pointer-events-none absolute left-3 h-3.5 w-3.5"
            strokeWidth={1.75}
          />
          <Input
            type="date"
            aria-label="Fecha del reporte"
            value={effectiveDate}
            onChange={(event) => setCustomDate(event.target.value)}
            className="w-40 py-1.5 pl-9 text-xs tabular-nums"
          />
        </div>
      </div>

      <div className="border-border overflow-hidden rounded-xl border">
        <div
          role="toolbar"
          aria-label="Herramientas de formato"
          className="border-border bg-muted flex flex-wrap items-center gap-1 border-b px-2.5 py-2"
        >
          <button
            type="button"
            onClick={() => applyFormatCommand("bold")}
            title="Negrita"
            aria-label="Negrita"
            className="text-foreground hover:border-border hover:bg-card focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <Bold className="h-3.5 w-3.5" strokeWidth={2} />
            <span className="hidden sm:inline">Negrita</span>
          </button>

          <button
            type="button"
            onClick={() => applyFormatCommand("italic")}
            title="Cursiva"
            aria-label="Cursiva"
            className="text-foreground hover:border-border hover:bg-card focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium italic transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <Italic className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Cursiva</span>
          </button>

          <button
            type="button"
            onClick={() => applyFormatCommand("underline")}
            title="Subrayado"
            aria-label="Subrayado"
            className="text-foreground hover:border-border hover:bg-card focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium underline transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <Underline className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Subrayado</span>
          </button>

          <span className="bg-border mx-1 h-4 w-px" />

          <button
            type="button"
            onClick={() => applyFormatCommand("insertUnorderedList")}
            title="Lista con viñetas"
            aria-label="Lista con viñetas"
            className="text-foreground hover:border-border hover:bg-card focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <List className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Viñetas</span>
          </button>

          <button
            type="button"
            onClick={() => applyFormatCommand("insertOrderedList")}
            title="Lista numerada"
            aria-label="Lista numerada"
            className="text-foreground hover:border-border hover:bg-card focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <ListOrdered className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Numerada</span>
          </button>

          <button
            type="button"
            onClick={() => applyFormatCommand("removeFormat")}
            title="Limpiar formato"
            aria-label="Limpiar formato"
            className="text-muted-foreground hover:border-border hover:bg-card hover:text-foreground focus-visible:ring-primary ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <Eraser className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Limpiar</span>
          </button>
        </div>

        <div
          ref={editorRef}
          contentEditable
          role="textbox"
          aria-multiline="true"
          aria-label="Contenido de la nota clínica"
          data-placeholder="Escribe aquí las indicaciones, interconsultas o novedades relevantes..."
          onInput={() => {
            if (errorMessage) setErrorMessage(null);
          }}
          className="rich-editor bg-card text-foreground min-h-48 p-3.5 text-sm leading-relaxed focus:outline-none"
        />
      </div>

      {errorMessage ? (
        <p role="alert" className="text-status-alert text-xs font-medium">
          {errorMessage}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {editingReport ? (
          <Button variant="outline" onClick={onCancelEdit}>
            Cancelar edición
          </Button>
        ) : null}
        <Button onClick={handleSave}>
          <Save className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>
            {editingReport ? "Actualizar reporte" : "Guardar reporte"}
          </span>
        </Button>
      </div>
    </Card>
  );
}
