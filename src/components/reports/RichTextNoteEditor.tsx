"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Bold,
  CalendarDays,
  Eraser,
  Italic,
  List,
  ListOrdered,
  Save,
  Search,
  Underline,
  User,
  X,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { Input } from "@/components/shared/ui/Input";
import { getTodayIsoDate } from "@/lib/dates";
import { hasVisibleHtmlText, sanitizeReportHtml } from "@/lib/sanitizeHtml";
import { matchesPatientQuery } from "@/lib/workflow";
import type { Patient } from "@/types/patient";
import type { ClinicalReport } from "@/types/report";

export interface RichTextNoteEditorProps {
  patients: Patient[];
  editingReport: ClinicalReport | null;
  onSave: (payload: {
    patientId?: string;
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
  patients,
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
  const comboboxRef = useRef<HTMLDivElement>(null);

  const [patientId, setPatientId] = useState(editingReport?.patientId ?? "");
  const [patientQuery, setPatientQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [customDate, setCustomDate] = useState<string | null>(
    editingReport?.date ?? null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const effectiveDate = customDate ?? clientToday;

  const selectedPatient = useMemo(
    () => patients.find((item) => item.id === patientId) ?? null,
    [patients, patientId],
  );

  const filteredPatients = useMemo(
    () => patients.filter((item) => matchesPatientQuery(item, patientQuery)),
    [patients, patientQuery],
  );

  useEffect(() => {
    const node = editorRef.current;
    if (!node) return;
    node.innerHTML = editingReport
      ? sanitizeReportHtml(editingReport.contentHtml)
      : "";
  }, [editingReport]);

  useEffect(() => {
    if (!isDropdownOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        comboboxRef.current &&
        !comboboxRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDropdownOpen]);

  function applyFormatCommand(command: string) {
    const node = editorRef.current;
    if (!node) return;
    node.focus();
    document.execCommand(command, false);
  }

  function handleSelectPatient(id: string) {
    setPatientId(id);
    setPatientQuery("");
    setIsDropdownOpen(false);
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
      patientId: patientId || undefined,
      date: effectiveDate || getTodayIsoDate(),
      contentHtml: sanitized,
    });

    if (!editingReport) {
      node.innerHTML = "";
      setPatientId("");
      setPatientQuery("");
    }
    setErrorMessage(null);
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {/* Buscador con autocompletado por HCL, nombre o cama */}
          <div ref={comboboxRef} className="relative w-full sm:max-w-sm">
            {selectedPatient ? (
              <div className="border-primary-border bg-primary-soft flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <User
                    className="text-primary h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="text-foreground truncate text-xs font-semibold">
                    {selectedPatient.firstName} {selectedPatient.lastName}
                  </span>
                  <Badge variant="primary" className="rounded-md px-1.5 py-0">
                    {selectedPatient.bedNumber}
                  </Badge>
                  <span className="text-muted-foreground font-mono text-xs tabular-nums">
                    {selectedPatient.dni}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPatientId("");
                    setPatientQuery("");
                    setIsDropdownOpen(true);
                  }}
                  title="Cambiar paciente"
                  aria-label="Quitar paciente seleccionado"
                  className="text-muted-foreground hover:bg-card hover:text-foreground focus-visible:ring-primary shrink-0 cursor-pointer rounded-md p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              </div>
            ) : (
              <div className="relative">
                <Search
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <Input
                  type="text"
                  value={patientQuery}
                  onFocus={() => setIsDropdownOpen(true)}
                  onChange={(event) => {
                    setPatientQuery(event.target.value);
                    setIsDropdownOpen(true);
                  }}
                  placeholder="Buscar paciente por HCL, nombre o cama..."
                  aria-label="Buscar y seleccionar paciente por HCL, nombre o cama"
                  aria-expanded={isDropdownOpen}
                  role="combobox"
                  aria-controls="report-patient-listbox"
                  className="py-1.5 pr-8 pl-9 text-xs"
                />
                {patientQuery ? (
                  <button
                    type="button"
                    onClick={() => setPatientQuery("")}
                    aria-label="Limpiar búsqueda de paciente"
                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer p-1"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                ) : null}
              </div>
            )}

            {isDropdownOpen && !selectedPatient ? (
              <div
                id="report-patient-listbox"
                role="listbox"
                className="border-border bg-surface absolute right-0 left-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-xl border p-1 shadow-lg"
              >
                {!patientQuery.trim() ? (
                  <button
                    type="button"
                    role="option"
                    aria-selected={patientId === ""}
                    onClick={() => handleSelectPatient("")}
                    className="hover:bg-muted text-muted-foreground hover:text-foreground flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors"
                  >
                    <span>Nota general del turno (sin paciente)</span>
                  </button>
                ) : null}

                {filteredPatients.length === 0 ? (
                  <div className="text-muted-foreground px-3 py-3 text-center text-xs">
                    No se encontraron pacientes con &ldquo;{patientQuery}
                    &rdquo;.
                  </div>
                ) : (
                  filteredPatients.map((patient) => (
                    <button
                      key={patient.id}
                      type="button"
                      role="option"
                      aria-selected={patientId === patient.id}
                      onClick={() => handleSelectPatient(patient.id)}
                      className="hover:bg-primary-soft flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-foreground truncate text-xs font-semibold">
                          {patient.firstName} {patient.lastName}
                        </div>
                        <div className="text-muted-foreground font-mono text-xs tabular-nums">
                          HCL {patient.dni}
                        </div>
                      </div>
                      <Badge variant="primary" className="shrink-0 rounded-md">
                        {patient.bedNumber}
                      </Badge>
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>

          {editingReport ? (
            <span className="border-primary-border bg-primary-soft text-primary rounded-full border px-2.5 py-0.5 text-xs font-semibold">
              Editando reporte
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
          className="rich-editor bg-card text-foreground min-h-36 p-3.5 text-sm leading-relaxed focus:outline-none"
        />
      </div>

      {errorMessage ? (
        <p role="alert" className="text-status-alert text-xs font-medium">
          {errorMessage}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {editingReport ? (
          <Button variant="outline" size="sm" onClick={onCancelEdit}>
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Cancelar edición</span>
          </Button>
        ) : null}
        <Button size="sm" onClick={handleSave}>
          <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>
            {editingReport ? "Actualizar reporte" : "Guardar reporte"}
          </span>
        </Button>
      </div>
    </Card>
  );
}
