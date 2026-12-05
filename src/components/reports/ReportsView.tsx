"use client";

import { useMemo, useState } from "react";
import { Printer, Search } from "lucide-react";
import { ReportHistoryList } from "@/components/reports/ReportHistoryList";
import { ReportsPrintModal } from "@/components/reports/ReportsPrintModal";
import { RichTextNoteEditor } from "@/components/reports/RichTextNoteEditor";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Input } from "@/components/shared/ui/Input";
import { formatClockTime, formatLongDate } from "@/lib/dates";
import { normalizeSearchText } from "@/lib/workflow";
import type { Patient } from "@/types/patient";
import type { ClinicalReport } from "@/types/report";

export function ReportsView() {
  const { patients, reports, addReport, updateReport, deleteReport } =
    usePendingStore();
  const [editingReport, setEditingReport] = useState<ClinicalReport | null>(
    null,
  );
  const [historyQuery, setHistoryQuery] = useState("");
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printGeneratedAt, setPrintGeneratedAt] = useState("");

  function handleOpenPrintModal() {
    const now = new Date();
    setPrintGeneratedAt(`${formatLongDate(now)} · ${formatClockTime(now)}`);
    setIsPrintModalOpen(true);
  }

  const patientsById = useMemo(() => {
    const map: Record<string, Patient> = {};
    for (const patient of patients) {
      map[patient.id] = patient;
    }
    return map;
  }, [patients]);

  const filteredReports = useMemo(() => {
    const query = normalizeSearchText(historyQuery);
    if (!query) return reports;
    return reports.filter((report) => {
      const patient = report.patientId
        ? patientsById[report.patientId]
        : undefined;
      const patientText = patient
        ? `${patient.firstName} ${patient.lastName} ${patient.dni} ${patient.bedNumber}`
        : "nota general del turno";
      const plainContent = report.contentHtml.replace(/<[^>]*>/g, " ");
      const searchable = normalizeSearchText(
        `${patientText} ${report.date} ${plainContent}`,
      );
      return searchable.includes(query);
    });
  }, [reports, patientsById, historyQuery]);

  function handleSave(payload: {
    patientId?: string;
    date: string;
    contentHtml: string;
  }) {
    if (editingReport) {
      updateReport(editingReport.id, payload);
      setEditingReport(null);
    } else {
      addReport(payload);
    }
  }

  function handleDelete(reportId: string) {
    deleteReport(reportId);
    if (editingReport?.id === reportId) {
      setEditingReport(null);
    }
  }

  return (
    <section aria-label="Interacciones y reportes médicos">
      <div className="clipboard-board">
        {/* Clip metálico decorativo superpuesto */}
        <div className="clipboard-clip" aria-hidden="true">
          <svg
            viewBox="0 0 320 96"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-auto w-full"
          >
            <defs>
              <linearGradient
                id="clip-metal-body"
                x1="160"
                y1="6"
                x2="160"
                y2="72"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="28%" stopColor="#CBD5E1" />
                <stop offset="55%" stopColor="#E2E8F0" />
                <stop offset="82%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#64748B" />
              </linearGradient>
              <linearGradient
                id="clip-metal-bar"
                x1="160"
                y1="54"
                x2="160"
                y2="88"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="18%" stopColor="#E2E8F0" />
                <stop offset="52%" stopColor="#F1F5F9" />
                <stop offset="84%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#94A3B8" />
              </linearGradient>
              <radialGradient
                id="clip-rivet"
                cx="0"
                cy="0"
                r="1"
                gradientUnits="userSpaceOnUse"
                gradientTransform="translate(0 0) scale(7)"
              >
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#334155" />
              </radialGradient>
            </defs>

            {/* Base posterior y hombros con remaches */}
            <path
              d="M66 56 C66 44 76 38 92 38 L122 38 C128 38 132 34 134 26 C138 12 148 4 160 4 C172 4 182 12 186 26 C188 34 192 38 198 38 L228 38 C244 38 254 44 254 56 L254 64 L66 64 Z"
              fill="url(#clip-metal-body)"
              stroke="#64748B"
              strokeWidth="1.2"
            />

            {/* Orificio superior del gancho */}
            <circle cx="160" cy="24" r="10.5" fill="#475569" />
            <circle cx="160" cy="24" r="8.2" fill="var(--background)" />
            <path
              d="M152 22 A8.5 8.5 0 0 1 168 22"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.75"
            />

            {/* Remaches metálicos izquierdo y derecho */}
            <circle cx="94" cy="50" r="5.5" fill="#475569" />
            <circle cx="93.5" cy="49.5" r="4" fill="#CBD5E1" />
            <circle cx="92.5" cy="48.5" r="1.4" fill="#FFFFFF" />

            <circle cx="226" cy="50" r="5.5" fill="#475569" />
            <circle cx="225.5" cy="49.5" r="4" fill="#CBD5E1" />
            <circle cx="224.5" cy="48.5" r="1.4" fill="#FFFFFF" />

            {/* Sombra suave proyectada por la barra sobre el papel */}
            <rect
              x="26"
              y="78"
              width="268"
              height="10"
              rx="5"
              fill="#0F172A"
              opacity="0.14"
            />

            {/* Barra sujetapapeles frontal */}
            <rect
              x="22"
              y="56"
              width="276"
              height="26"
              rx="9"
              fill="url(#clip-metal-bar)"
              stroke="#94A3B8"
              strokeWidth="1.2"
            />
            {/* Brillo especular superior de la barra */}
            <line
              x1="34"
              y1="60"
              x2="286"
              y2="60"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.9"
            />
            {/* Línea sutil inferior de volumen */}
            <line
              x1="30"
              y1="78"
              x2="290"
              y2="78"
              stroke="#64748B"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.45"
            />
          </svg>
        </div>

        {/* Hoja de papel con el contenido intacto */}
        <div className="clipboard-paper space-y-5">
          <RichTextNoteEditor
            key={editingReport?.id ?? "new-report"}
            patients={patients}
            editingReport={editingReport}
            onSave={handleSave}
            onCancelEdit={() => setEditingReport(null)}
          />

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative w-full sm:max-w-sm">
                <Search
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <Input
                  type="search"
                  value={historyQuery}
                  onChange={(event) => setHistoryQuery(event.target.value)}
                  placeholder="Buscar en reportes o paciente..."
                  aria-label="Buscar en el historial de reportes"
                  className="bg-card pl-10"
                />
              </div>

              <button
                type="button"
                onClick={handleOpenPrintModal}
                title="Imprimir reporte de Interacciones y Reportes"
                aria-label="Imprimir o exportar Interacciones y Reportes en PDF"
                className="border-border bg-card text-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none sm:py-2.5 sm:text-sm"
              >
                <Printer className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Imprimir</span>
              </button>
            </div>

            <ReportHistoryList
              reports={filteredReports}
              patientsById={patientsById}
              onEdit={(report) => setEditingReport(report)}
              onDelete={handleDelete}
            />
          </div>
        </div>
      </div>

      <ReportsPrintModal
        key={isPrintModalOpen ? `reports-print-${historyQuery}` : "reports-print-closed"}
        open={isPrintModalOpen}
        patients={patients}
        patientsById={patientsById}
        reports={reports}
        initialQuery={historyQuery}
        generatedAtLabel={printGeneratedAt}
        onClose={() => setIsPrintModalOpen(false)}
      />
    </section>
  );
}
