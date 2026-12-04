import { formatDateDMY } from "@/lib/dates";
import { sanitizeReportHtml } from "@/lib/sanitizeHtml";
import { getPendingStatusLabel } from "@/lib/workflow";
import type {
  FamilyContactRecord,
  FamilyFilter,
  FamilyNotifyStatus,
} from "@/types/family";
import type { Patient } from "@/types/patient";
import type { PendingTask } from "@/types/pending";
import type { ClinicalReport } from "@/types/report";

export interface PrintReportOptions {
  includePending: boolean;
  includeInProgress: boolean;
  includeCompleted: boolean;
  includePatientsWithoutTasks: boolean;
  showFamilyInfo: boolean;
  familyFilter: FamilyFilter;
  includeNotes: boolean;
  includeGeneralNotes: boolean;
}

export const DEFAULT_PRINT_OPTIONS: PrintReportOptions = {
  includePending: true,
  includeInProgress: true,
  includeCompleted: true,
  includePatientsWithoutTasks: true,
  showFamilyInfo: true,
  familyFilter: "all",
  includeNotes: true,
  includeGeneralNotes: true,
};

export interface PrintablePatientRow {
  patient: Patient;
  tasks: PendingTask[];
  familyRecord?: FamilyContactRecord;
  reports: ClinicalReport[];
}

export interface PrintableReportDataset {
  rows: PrintablePatientRow[];
  generalReports: ClinicalReport[];
  totals: {
    patients: number;
    pending: number;
    inProgress: number;
    completed: number;
    informed: number;
    notInformed: number;
    notes: number;
  };
}

export function getFamilyStatusLabel(status?: FamilyNotifyStatus): string {
  if (status === "informed") return "Informado";
  if (status === "not_informed") return "No informado";
  return "Sin registrar";
}

export function buildPrintReportData(
  patients: readonly Patient[],
  tasks: readonly PendingTask[],
  familyRecords: Record<string, FamilyContactRecord>,
  reports: readonly ClinicalReport[],
  options: PrintReportOptions,
): PrintableReportDataset {
  const rows: PrintablePatientRow[] = [];
  let pending = 0;
  let inProgress = 0;
  let completed = 0;
  let informed = 0;
  let notInformed = 0;
  let patientNotesCount = 0;

  for (const patient of patients) {
    const familyRecord = familyRecords[patient.id];
    const familyStatus: FamilyNotifyStatus =
      familyRecord?.status ?? "unregistered";

    if (
      options.familyFilter !== "all" &&
      familyStatus !== options.familyFilter
    ) {
      continue;
    }

    const allPatientTasks = tasks.filter(
      (task) => task.patientId === patient.id,
    );
    const matchingTasks = allPatientTasks.filter((task) => {
      if (task.status === "pending") return options.includePending;
      if (task.status === "in_progress") return options.includeInProgress;
      return options.includeCompleted;
    });

    const hasNoTasksAtAll = allPatientTasks.length === 0;
    if (matchingTasks.length === 0) {
      if (!(hasNoTasksAtAll && options.includePatientsWithoutTasks)) {
        continue;
      }
    }

    const patientReports = options.includeNotes
      ? reports.filter((report) => report.patientId === patient.id)
      : [];

    for (const task of matchingTasks) {
      if (task.status === "pending") pending += 1;
      else if (task.status === "in_progress") inProgress += 1;
      else completed += 1;
    }

    if (familyStatus === "informed") informed += 1;
    else if (familyStatus === "not_informed") notInformed += 1;

    patientNotesCount += patientReports.length;

    rows.push({
      patient,
      tasks: matchingTasks,
      familyRecord,
      reports: patientReports,
    });
  }

  const generalReports =
    options.includeNotes && options.includeGeneralNotes
      ? reports.filter((report) => !report.patientId)
      : [];

  return {
    rows,
    generalReports,
    totals: {
      patients: rows.length,
      pending,
      inProgress,
      completed,
      informed,
      notInformed,
      notes: patientNotesCount + generalReports.length,
    },
  };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildActiveFiltersSummary(options: PrintReportOptions): string {
  const states: string[] = [];
  if (options.includePending) states.push("Pendiente");
  if (options.includeInProgress) states.push("En proceso");
  if (options.includeCompleted) states.push("Finalizado");
  const statesText = states.length > 0 ? states.join(", ") : "Ninguno";

  const familyText =
    options.familyFilter === "all"
      ? "Todos"
      : getFamilyStatusLabel(options.familyFilter);

  return `Estados: ${statesText} · Familiar: ${familyText}`;
}

export function generatePrintableReportHtml(
  dataset: PrintableReportDataset,
  options: PrintReportOptions,
  generatedAtLabel: string,
): string {
  const filtersSummary = escapeHtml(buildActiveFiltersSummary(options));

  const colCount = options.showFamilyInfo ? 6 : 5;

  const tableRowsHtml =
    dataset.rows.length === 0
      ? `<tr><td colspan="${colCount}" class="empty-cell">No hay pacientes que coincidan con los filtros seleccionados.</td></tr>`
      : dataset.rows
          .map(({ patient, tasks, familyRecord, reports }) => {
            const studiesHtml =
              tasks.length === 0
                ? `<span class="muted-text">Sin estudios</span>`
                : `<ul class="study-list">${tasks
                    .map(
                      (task) => `<li>
                        <span class="task-title">${escapeHtml(task.title)}</span>
                        <span class="task-date">(${escapeHtml(formatDateDMY(task.scheduledDate))})</span>
                      </li>`,
                    )
                    .join("")}</ul>`;

            const statesHtml =
              tasks.length === 0
                ? `<span class="badge badge-neutral">Sin pendientes</span>`
                : `<ul class="study-list">${tasks
                    .map((task) => {
                      const cls =
                        task.status === "pending"
                          ? "badge-pending"
                          : task.status === "in_progress"
                            ? "badge-progress"
                            : "badge-done";
                      return `<li><span class="badge ${cls}">${escapeHtml(getPendingStatusLabel(task.status))}</span></li>`;
                    })
                    .join("")}</ul>`;

            const familyStatus = familyRecord?.status ?? "unregistered";
            const familyCls =
              familyStatus === "informed"
                ? "badge-done"
                : familyStatus === "not_informed"
                  ? "badge-alert"
                  : "badge-neutral";
            const familyCellHtml = options.showFamilyInfo
              ? `<td>
                  <span class="badge ${familyCls}">${escapeHtml(getFamilyStatusLabel(familyStatus))}</span>
                  ${
                    familyRecord?.note
                      ? `<div class="family-note">${escapeHtml(familyRecord.note)}</div>`
                      : ""
                  }
                </td>`
              : "";

            const notesRowHtml =
              options.includeNotes && reports.length > 0
                ? `<tr class="notes-subrow">
                    <td colspan="${colCount}">
                      <div class="notes-box">
                        <div class="notes-heading">Notas e Interacciones (${reports.length})</div>
                        ${reports
                          .map(
                            (rep) => `<div class="note-entry">
                              <span class="note-date">${escapeHtml(formatDateDMY(rep.date))}</span>
                              <div class="note-body">${sanitizeReportHtml(rep.contentHtml)}</div>
                            </div>`,
                          )
                          .join("")}
                      </div>
                    </td>
                  </tr>`
                : "";

            return `<tr class="patient-row">
              <td class="mono">${escapeHtml(patient.dni)}</td>
              <td class="patient-name">${escapeHtml(`${patient.firstName} ${patient.lastName}`)}</td>
              <td><span class="badge badge-primary">${escapeHtml(patient.bedNumber)}</span></td>
              <td>${studiesHtml}</td>
              <td>${statesHtml}</td>
              ${familyCellHtml}
            </tr>${notesRowHtml}`;
          })
          .join("");

  const generalNotesSection =
    options.includeNotes && dataset.generalReports.length > 0
      ? `<section class="general-notes">
          <h2>Notas Generales del Turno (${dataset.generalReports.length})</h2>
          ${dataset.generalReports
            .map(
              (rep) => `<div class="general-note-card">
                <div class="note-date">Fecha: ${escapeHtml(formatDateDMY(rep.date))}</div>
                <div class="note-body">${sanitizeReportHtml(rep.contentHtml)}</div>
              </div>`,
            )
            .join("")}
        </section>`
      : "";

  return `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>SSC — Reporte Clínico de Pacientes</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 14mm 12mm;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        color: #0f172a;
        background: #ffffff;
        font-size: 11px;
        line-height: 1.45;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .doc-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        border-bottom: 2px solid #2563eb;
        padding-bottom: 10px;
        margin-bottom: 12px;
      }
      .brand-kicker {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #2563eb;
      }
      .doc-title {
        margin: 2px 0 0;
        font-size: 18px;
        font-weight: 800;
        color: #0f172a;
      }
      .doc-meta {
        text-align: right;
        font-size: 10px;
        color: #475569;
        font-variant-numeric: tabular-nums;
      }
      .doc-meta strong {
        color: #0f172a;
      }
      .kpi-strip {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
        margin-bottom: 14px;
      }
      .kpi {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 7px 10px;
        background: #f8fafc;
      }
      .kpi-label {
        font-size: 9px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #475569;
        font-weight: 700;
      }
      .kpi-value {
        font-size: 16px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        margin-top: 2px;
      }
      .kpi-pending .kpi-value { color: #b45309; }
      .kpi-progress .kpi-value { color: #7c3aed; }
      .kpi-done .kpi-value { color: #15803d; }
      table {
        width: 100%;
        border-collapse: collapse;
        border: 1px solid #cbd5e1;
      }
      thead th {
        background: #f1f5f9;
        color: #334155;
        text-align: left;
        font-size: 9.5px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        padding: 7px 8px;
        border-bottom: 1px solid #cbd5e1;
      }
      tbody td {
        padding: 7px 8px;
        border-bottom: 1px solid #e2e8f0;
        vertical-align: top;
      }
      tr.patient-row {
        break-inside: avoid;
      }
      tr.notes-subrow td {
        background: #f8fafc;
        padding-top: 4px;
        padding-bottom: 8px;
      }
      .mono {
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: #334155;
      }
      .patient-name {
        font-weight: 700;
        color: #0f172a;
      }
      .badge {
        display: inline-block;
        padding: 2px 7px;
        border-radius: 999px;
        font-size: 9.5px;
        font-weight: 700;
        white-space: nowrap;
        border: 1px solid transparent;
      }
      .badge-primary { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
      .badge-neutral { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
      .badge-pending { background: #fef3c7; color: #b45309; border-color: #fcd34d; }
      .badge-progress { background: #f3e8ff; color: #7c3aed; border-color: #d8b4fe; }
      .badge-done { background: #dcfce7; color: #15803d; border-color: #86efac; }
      .badge-alert { background: #fee2e2; color: #b91c1c; border-color: #fca5a5; }
      .study-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .study-list li {
        min-height: 18px;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
      }
      .muted-text {
        color: #64748b;
      }
      .task-title {
        font-weight: 600;
        color: #0f172a;
      }
      .task-date {
        font-size: 9.5px;
        color: #64748b;
        font-variant-numeric: tabular-nums;
      }
      .family-note {
        margin-top: 3px;
        font-size: 9.5px;
        color: #475569;
      }
      .notes-box {
        border-left: 3px solid #2563eb;
        padding-left: 8px;
      }
      .notes-heading {
        font-size: 9px;
        font-weight: 700;
        text-transform: uppercase;
        color: #2563eb;
        margin-bottom: 4px;
      }
      .note-entry {
        margin-bottom: 4px;
      }
      .note-date {
        font-size: 9.5px;
        font-weight: 700;
        color: #475569;
        font-variant-numeric: tabular-nums;
      }
      .note-body p {
        margin: 2px 0;
      }
      .note-body ul, .note-body ol {
        margin: 2px 0 2px 16px;
        padding: 0;
      }
      .general-notes {
        margin-top: 16px;
        break-inside: avoid;
      }
      .general-notes h2 {
        font-size: 12px;
        font-weight: 800;
        color: #0f172a;
        border-bottom: 1px solid #cbd5e1;
        padding-bottom: 4px;
        margin: 0 0 8px;
      }
      .general-note-card {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 8px 10px;
        margin-bottom: 8px;
        background: #f8fafc;
        break-inside: avoid;
      }
      .empty-cell {
        text-align: center;
        padding: 20px;
        color: #64748b;
      }
      .doc-footer {
        margin-top: 20px;
        padding-top: 10px;
        border-top: 1px solid #e2e8f0;
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        font-size: 9.5px;
        color: #64748b;
      }
      .signature-line {
        width: 180px;
        border-top: 1px solid #94a3b8;
        padding-top: 4px;
        text-align: center;
        color: #475569;
      }
    </style>
  </head>
  <body>
    <header class="doc-header">
      <div>
        <div class="brand-kicker">SSC · Sistema de Seguimiento Clínico</div>
        <h1 class="doc-title">Reporte de Lista de Pacientes</h1>
      </div>
      <div class="doc-meta">
        <div><strong>Emitido:</strong> ${escapeHtml(generatedAtLabel)}</div>
        <div>${filtersSummary}</div>
      </div>
    </header>

    <table>
      <thead>
        <tr>
          <th style="width: 72px;">DNI</th>
          <th style="width: 145px;">Paciente</th>
          <th style="width: 72px;">Cama</th>
          <th>Estudios</th>
          <th style="width: 88px;">Estado</th>
          ${options.showFamilyInfo ? `<th style="width: 120px;">Familiar</th>` : ""}
        </tr>
      </thead>
      <tbody>
        ${tableRowsHtml}
      </tbody>
    </table>

    ${generalNotesSection}

    <footer class="doc-footer">
      <div>Generado por SSC — Sistema de Seguimiento Clínico</div>
      <div class="signature-line">Firma / Sello del Médico</div>
    </footer>
  </body>
</html>`;
}

export function printClinicalReportHtml(html: string): void {
  if (typeof document === "undefined") return;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  const doc = iframe.contentDocument ?? win?.document;
  if (!win || !doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 300);
  };

  win.onafterprint = cleanup;
  setTimeout(() => {
    win.focus();
    win.print();
  }, 150);
}
