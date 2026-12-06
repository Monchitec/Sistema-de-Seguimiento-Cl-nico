import { formatDateDMY } from "@/lib/dates";
import { calculateAgeYears, getPatientFullName } from "@/lib/patient";
import type {
  DischargeCondition,
  EpicrisisRaceCode,
  EpicrisisRecord,
} from "@/types/epicrisis";
import type { MaritalStatus, Patient } from "@/types/patient";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatDateWithOptionalTime(date: string, time: string): string {
  const formattedDate = formatDateDMY(date.trim());
  const cleanTime = time.trim();
  if (formattedDate && cleanTime) {
    return `${formattedDate}  ${cleanTime} h`;
  }
  if (formattedDate) return formattedDate;
  if (cleanTime) return `${cleanTime} h`;
  return "";
}

function mapMaritalStatusToInitial(
  status?: MaritalStatus | "",
): "S" | "C" | "V" | "D" | "" {
  switch (status) {
    case "soltero":
      return "S";
    case "casado":
      return "C";
    case "viudo":
      return "V";
    case "divorciado":
      return "D";
    default:
      return "";
  }
}

function renderCircledChoices<T extends string>(
  items: readonly { code: T; label: string }[],
  selected: T | "",
): string {
  return items
    .map((item) => {
      const isSelected = selected !== "" && item.code === selected;
      return `<span class="choice-item${isSelected ? " is-selected" : ""}">${escapeHtml(item.label)}</span>`;
    })
    .join(" ");
}

/**
 * Divide texto multilínea en líneas individuales ajustadas a la capacidad de
 * caracteres de cada línea punteada para que siempre se impriman con bordes CSS
 * reales (independiente de la opción "Gráficos de fondo" del navegador).
 */
function wrapTextToDottedLines(
  text: string,
  firstLineMaxChars: number,
  fullLineMaxChars: number,
  minLines: number,
  maxLines: number,
): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  const lines: string[] = [];

  if (normalized) {
    const paragraphs = normalized.split("\n");
    for (const paragraph of paragraphs) {
      const cleanParagraph = paragraph.trim();
      if (!cleanParagraph) {
        if (lines.length < maxLines) {
          lines.push("");
        }
        continue;
      }

      const words = cleanParagraph.split(/\s+/);
      let currentLine = "";

      for (const word of words) {
        const limit = lines.length === 0 ? firstLineMaxChars : fullLineMaxChars;
        const candidate = currentLine ? `${currentLine} ${word}` : word;

        if (candidate.length <= limit) {
          currentLine = candidate;
        } else {
          if (currentLine) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            // Palabra más larga que la línea
            lines.push(word.slice(0, limit));
            currentLine = word.slice(limit);
          }
        }
      }

      if (currentLine) {
        lines.push(currentLine);
      }
    }
  }

  // Si excede maxLines, fusionar el sobrante en la última línea para no perder contenido
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines - 1);
    const overflow = lines.slice(maxLines - 1).join(" ");
    kept.push(overflow);
    lines.length = 0;
    lines.push(...kept);
  }

  while (lines.length < minLines) {
    lines.push("");
  }

  return lines;
}

function renderInlineDottedSection(
  label: string,
  text: string,
  firstLineChars: number,
  fullLineChars: number,
  minLines: number,
  maxLines = minLines + 2,
): string {
  const lines = wrapTextToDottedLines(
    text,
    firstLineChars,
    fullLineChars,
    minLines,
    maxLines,
  );
  const isDense = lines.length > minLines;
  const firstRow = `
    <div class="ep-row${isDense ? " is-dense" : ""}">
      <span class="ep-label">${escapeHtml(label)}</span>
      <span class="ep-dot-field">${escapeHtml(lines[0] ?? "")}</span>
    </div>`;

  const restRows = lines
    .slice(1)
    .map(
      (line) =>
        `<div class="ep-dot-full${isDense ? " is-dense" : ""}">${escapeHtml(line)}</div>`,
    )
    .join("");

  return `<div class="ep-section">${firstRow}${restRows}</div>`;
}

function renderStackedDottedSection(
  label: string,
  text: string,
  fullLineChars: number,
  minLines: number,
  maxLines = minLines + 2,
): string {
  const lines = wrapTextToDottedLines(
    text,
    fullLineChars,
    fullLineChars,
    minLines,
    maxLines,
  );
  const isDense = lines.length > minLines;
  const rows = lines
    .map(
      (line) =>
        `<div class="ep-dot-full${isDense ? " is-dense" : ""}">${escapeHtml(line)}</div>`,
    )
    .join("");

  return `
    <div class="ep-section">
      <div class="ep-label-top">${escapeHtml(label)}</div>
      ${rows}
    </div>`;
}

export type EpicrisisPrintScope = "sheet1" | "sheet2" | "both";

export interface EpicrisisPrintOptions {
  assetOrigin?: string;
  previewMode?: boolean;
  sheets?: EpicrisisPrintScope;
}

export function generateEpicrisisPrintableHtml(
  patient: Patient,
  record: EpicrisisRecord,
  options: EpicrisisPrintOptions = {},
): string {
  const origin =
    options.assetOrigin ??
    (typeof window !== "undefined" ? window.location.origin : "");
  const logoSrc = `${origin}/essalud-logo.png`;

  const fullName = getPatientFullName(patient);
  const ageYears = calculateAgeYears(patient.birthDate);
  const ageText = ageYears !== null ? `${ageYears} años` : "";
  const admissionDateText = formatDateDMY(patient.admissionDate ?? "");
  const altaDateText = formatDateWithOptionalTime(
    record.dischargeDate,
    record.dischargeTime,
  );
  const deathDateText = formatDateWithOptionalTime(
    record.deathDate,
    record.deathTime,
  );
  const epicrisisAltaDate = formatDateDMY(
    record.epicrisisDischargeDate || record.dischargeDate,
  );

  const raceChoices: readonly { code: EpicrisisRaceCode; label: string }[] = [
    { code: "B", label: "B." },
    { code: "N", label: "N." },
    { code: "I", label: "I." },
    { code: "A", label: "A." },
    { code: "M", label: "M." },
  ];

  const maritalInitial = mapMaritalStatusToInitial(record.maritalStatus);
  const maritalChoices = [
    { code: "S" as const, label: "S." },
    { code: "C" as const, label: "C." },
    { code: "V" as const, label: "V." },
    { code: "D" as const, label: "D." },
  ];

  const sexChoices = [
    { code: "M" as const, label: "M." },
    { code: "F" as const, label: "F." },
  ];

  const conditionChoices: readonly {
    code: DischargeCondition;
    label: string;
  }[] = [
    { code: "curado", label: "Curado" },
    { code: "aliviado", label: "Aliviado" },
    { code: "muerto", label: "Muerto" },
    { code: "autopsia", label: "Autopsia" },
  ];

  // Exactamente 8 filas de ancho completo en la tabla de Diagnóstico,
  // repartiendo el texto por saltos de línea y ajuste de palabras (~100 car./línea)
  const rawDiagnosisText = record.diagnoses
    .map((row) => row?.diagnosis?.trim() ?? "")
    .filter(Boolean)
    .join("\n");

  const wrappedDiagnosisLines: string[] = [];
  const maxCharsPerDiagLine = 100;
  for (const paragraph of rawDiagnosisText.split(/\r?\n/)) {
    if (!paragraph.trim()) {
      wrappedDiagnosisLines.push("");
      continue;
    }
    let current = "";
    for (const word of paragraph.split(/\s+/)) {
      if (!current) {
        if (word.length <= maxCharsPerDiagLine) {
          current = word;
        } else {
          for (let i = 0; i < word.length; i += maxCharsPerDiagLine) {
            wrappedDiagnosisLines.push(word.slice(i, i + maxCharsPerDiagLine));
          }
        }
      } else if (current.length + 1 + word.length <= maxCharsPerDiagLine) {
        current += ` ${word}`;
      } else {
        wrappedDiagnosisLines.push(current);
        if (word.length <= maxCharsPerDiagLine) {
          current = word;
        } else {
          current = "";
          for (let i = 0; i < word.length; i += maxCharsPerDiagLine) {
            wrappedDiagnosisLines.push(word.slice(i, i + maxCharsPerDiagLine));
          }
        }
      }
    }
    if (current) wrappedDiagnosisLines.push(current);
  }

  const diagnosisRows = Array.from({ length: 8 }, (_, index) => {
    const lineText = wrappedDiagnosisLines[index] ?? "";
    return `
      <tr>
        <td class="diag-cell" colspan="2">${escapeHtml(lineText)}</td>
      </tr>`;
  }).join("");

  // Exactamente 5 filas en la tabla de Operaciones (igual a la plantilla PDF)
  const operationRows = Array.from({ length: 5 }, (_, index) => {
    const row = record.operations[index];
    return `
      <tr>
        <td class="oper-cell">${escapeHtml(row?.description?.trim() ?? "")}</td>
      </tr>`;
  }).join("");

  const conditionHtml = conditionChoices
    .map((item) => {
      const isSelected = record.dischargeCondition === item.code;
      return `<span class="cond-item${isSelected ? " is-selected" : ""}">${escapeHtml(item.label)}</span>`;
    })
    .join("");

  const sexLabelPage2 =
    patient.sex === "M"
      ? "Masculino (M)"
      : patient.sex === "F"
        ? "Femenino (F)"
        : "";

  const sheets: EpicrisisPrintScope = options.sheets ?? "both";
  const includeSheet1 = sheets === "sheet1" || sheets === "both";
  const includeSheet2 = sheets === "sheet2" || sheets === "both";

  const sheetTitlePrefix =
    sheets === "sheet1"
      ? "Historia Clínica"
      : sheets === "sheet2"
        ? "Epicrisis"
        : "Historia Clínica y Epicrisis";
  const pageTitle = `${sheetTitlePrefix} - ${fullName || patient.dni}`;

  return `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(pageTitle)}</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 0;
      }

      * {
        box-sizing: border-box;
      }

      html,
      body {
        margin: 0;
        padding: 0;
        background: ${options.previewMode ? "#e2e8f0" : "#ffffff"};
        color: #111111;
        font-family: Arial, Helvetica, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      .pages-wrapper {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: ${options.previewMode ? "18px" : "0"};
        padding: ${options.previewMode ? "16px 0 24px" : "0"};
      }

      .sheet {
        width: 210mm;
        height: 297mm;
        background: #ffffff;
        padding: 9.5mm 11mm 8.5mm 11mm;
        display: flex;
        flex-direction: column;
        position: relative;
        overflow: hidden;
        ${options.previewMode ? "box-shadow: 0 8px 28px rgba(15, 23, 42, 0.18);" : ""}
      }

      .sheet-page-1 {
        ${includeSheet2 ? "page-break-after: always;\n        break-after: page;" : ""}
      }

      /* ===================== HOJA 1: HISTORIA CLÍNICA ===================== */
      .hc-top-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12mm;
        margin-bottom: 2.5mm;
      }

      .hc-logo-wrap {
        width: 58mm;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
      }

      .hc-logo-img {
        display: block;
        width: 34mm;
        height: auto;
        object-fit: contain;
      }

      .hc-logo-sub {
        font-size: 7.5pt;
        margin-top: 0.6mm;
        color: #111111;
      }

      .hc-logo-red {
        font-size: 7.8pt;
        font-weight: 700;
        letter-spacing: 0.2px;
        margin-top: 0.3mm;
        color: #111111;
      }

      .hc-reg-fields {
        width: 78mm;
        padding-top: 2mm;
        font-size: 9.5pt;
      }

      .hc-reg-row {
        display: flex;
        align-items: flex-end;
        gap: 2mm;
        margin-bottom: 3mm;
      }

      .hc-reg-label {
        white-space: nowrap;
        min-width: 24mm;
      }

      .hc-solid-line {
        flex: 1;
        border-bottom: 0.9px solid #111111;
        min-height: 4.5mm;
        padding: 0 1.5mm 0.4mm;
        font-size: 9.5pt;
        font-weight: 600;
        line-height: 1.2;
      }

      .hc-main-title {
        text-align: center;
        font-family: "Times New Roman", Georgia, serif;
        font-size: 18pt;
        font-weight: 700;
        letter-spacing: 0.6px;
        margin: 1mm 0 2.5mm;
      }

      .hc-frame {
        border: 1.2px solid #111111;
        flex: 1;
        display: flex;
        flex-direction: column;
      }

      .hc-filiation {
        padding: 4.5mm 4mm 3.5mm;
        font-size: 9.5pt;
        border-bottom: 1px solid #111111;
      }

      .hc-name-row {
        display: flex;
        align-items: flex-end;
        gap: 2mm;
      }

      .hc-name-grid {
        flex: 1;
        display: grid;
        grid-template-columns: 1fr 1fr 1.15fr;
        border-bottom: 0.9px solid #111111;
        padding-bottom: 0.6mm;
        min-height: 5.2mm;
        text-align: center;
        font-weight: 600;
        font-size: 10pt;
      }

      .hc-sex-block {
        white-space: nowrap;
        font-size: 8.5pt;
        padding-bottom: 0.4mm;
      }

      .hc-name-captions {
        display: grid;
        grid-template-columns: 1fr 1fr 1.15fr;
        text-align: center;
        font-size: 7.5pt;
        margin-top: 0.8mm;
        margin-right: 17mm;
        margin-bottom: 3.5mm;
      }

      .hc-info-row {
        display: flex;
        align-items: flex-end;
        gap: 4mm;
        margin-bottom: 3.2mm;
      }

      .hc-info-row:last-child {
        margin-bottom: 0.5mm;
      }

      .hc-field {
        display: flex;
        align-items: flex-end;
        gap: 1.5mm;
        min-width: 0;
      }

      .hc-field-label {
        white-space: nowrap;
      }

      .choice-item {
        display: inline-block;
        padding: 0 2.2px;
        margin: 0 1px;
        border-radius: 999px;
        line-height: 1.15;
      }

      .choice-item.is-selected {
        border: 1.25px solid #111111;
        font-weight: 700;
      }

      .hc-table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
      }

      .hc-table th {
        font-size: 10pt;
        font-weight: 400;
        letter-spacing: 0.5px;
        padding: 2mm 3mm;
        border-bottom: 1px solid #111111;
      }

      .hc-table td {
        height: 8mm;
        padding: 1mm 3mm;
        border-bottom: 0.9px solid #111111;
        font-size: 9.5pt;
        line-height: 1.15;
        vertical-align: middle;
        overflow: hidden;
        white-space: normal;
        overflow-wrap: anywhere;
      }

      .hc-table .clave-cell {
        text-align: center;
        font-family: "Courier New", Courier, monospace;
        font-weight: 700;
        white-space: nowrap;
      }

      .hc-oper-header {
        text-align: center;
        font-size: 10pt;
        font-weight: 400;
        letter-spacing: 0.5px;
        padding: 2mm 3mm;
        border-bottom: 1px solid #111111;
      }

      .hc-footer {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 3.5mm 4.5mm 3mm;
        font-size: 9.5pt;
      }

      .hc-conditions {
        display: flex;
        align-items: center;
        gap: 11mm;
      }

      .cond-item {
        display: inline-block;
        padding: 1px 6px;
        border-radius: 999px;
      }

      .cond-item.is-selected {
        border: 1.3px solid #111111;
        font-weight: 700;
      }

      .hc-signature-wrap {
        display: flex;
        justify-content: flex-end;
        padding-right: 4mm;
      }

      .hc-signature-box {
        width: 56mm;
        text-align: center;
        font-size: 8.5pt;
      }

      .hc-signature-line {
        border-top: 1.1px dotted #111111;
        padding-top: 1.2mm;
      }

      .hc-cod {
        font-size: 7.8pt;
        margin-top: 1.2mm;
      }

      /* ===================== HOJA 2: EPICRISIS ===================== */
      .ep-frame {
        border: 1.2px solid #111111;
        flex: 1;
        display: flex;
        flex-direction: column;
      }

      .ep-header {
        display: flex;
        border-bottom: 1.1px solid #111111;
        min-height: 15.5mm;
      }

      .ep-title-area {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .ep-title {
        font-size: 13pt;
        font-weight: 700;
        letter-spacing: 4.5px;
        border-bottom: 1.5px solid #111111;
        padding-bottom: 0.4mm;
        padding-left: 4.5px;
      }

      .ep-ss-hc-box {
        width: 44mm;
        border-left: 1.1px solid #111111;
        padding: 2mm 3mm;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        font-size: 9pt;
      }

      .ep-ss-hc-line {
        display: flex;
        align-items: baseline;
        gap: 1.5mm;
      }

      .ep-body {
        flex: 1;
        padding: 4.5mm 4mm 4mm;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        font-size: 9.2pt;
      }

      .ep-section {
        margin-bottom: 1.8mm;
      }

      .ep-row {
        display: flex;
        align-items: flex-end;
        gap: 1.8mm;
        min-height: 6.2mm;
        margin-bottom: 0.6mm;
      }

      .ep-row.is-dense {
        min-height: 5.5mm;
        font-size: 8.6pt;
      }

      .ep-multi-row {
        display: flex;
        align-items: flex-end;
        gap: 3mm;
        min-height: 6.2mm;
        margin-bottom: 1.2mm;
      }

      .ep-inline-group {
        display: flex;
        align-items: flex-end;
        gap: 1.5mm;
        min-width: 0;
      }

      .ep-label {
        white-space: nowrap;
      }

      .ep-label-top {
        margin-bottom: 0.4mm;
      }

      .ep-dot-field {
        flex: 1;
        border-bottom: 1.1px dotted #111111;
        min-height: 4.7mm;
        padding: 0 1.2mm 0.3mm;
        line-height: 1.25;
        font-size: 9pt;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .ep-dot-full {
        width: 100%;
        border-bottom: 1.1px dotted #111111;
        min-height: 5.9mm;
        padding: 1.2mm 1.2mm 0.3mm;
        line-height: 1.22;
        font-size: 9pt;
      }

      .ep-dot-full.is-dense {
        min-height: 5.2mm;
        padding-top: 0.8mm;
        font-size: 8.5pt;
      }

      .ep-x-mark {
        text-align: center;
        font-weight: 700;
        font-size: 10.5pt;
        letter-spacing: 0.5px;
      }

      .ep-bottom-block {
        margin-top: 2mm;
      }

      @media print {
        html,
        body {
          background: #ffffff !important;
        }
        .pages-wrapper {
          padding: 0 !important;
          gap: 0 !important;
        }
        .sheet {
          box-shadow: none !important;
        }
      }
    </style>
  </head>
  <body>
    <div class="pages-wrapper">
      ${
        includeSheet1
          ? `<!-- ==================== HOJA 1: HISTORIA CLÍNICA ==================== -->
      <section class="sheet sheet-page-1" aria-label="Hoja 1: Historia Clínica">
        <div class="hc-top-header">
          <div class="hc-logo-wrap">
            <img
              class="hc-logo-img"
              src="${escapeHtml(logoSrc)}"
              alt="EsSalud"
            />
            <div class="hc-logo-sub">Seguridad Social para Todos</div>
            <div class="hc-logo-red">RED ASISTENCIAL ALMENARA</div>
          </div>
          <div class="hc-reg-fields">
            <div class="hc-reg-row">
              <span class="hc-reg-label">Nº de Seguro</span>
              <span class="hc-solid-line">${escapeHtml(record.insuranceNumber.trim())}</span>
            </div>
            <div class="hc-reg-row">
              <span class="hc-reg-label">Nº de Registro</span>
              <span class="hc-solid-line">${escapeHtml(record.registrationNumber.trim())}</span>
            </div>
          </div>
        </div>

        <h1 class="hc-main-title">HISTORIA CLINICA</h1>

        <div class="hc-frame">
          <div class="hc-filiation">
            <div class="hc-name-row">
              <div class="hc-name-grid">
                <span>${escapeHtml(patient.paternalLastName.trim())}</span>
                <span>${escapeHtml(patient.maternalLastName.trim())}</span>
                <span>${escapeHtml(patient.firstName.trim())}</span>
              </div>
              <div class="hc-sex-block">
                Sexo ${renderCircledChoices(sexChoices, patient.sex ?? "")}
              </div>
            </div>
            <div class="hc-name-captions">
              <span>Apellido Pat.</span>
              <span>Apellido Mat.</span>
              <span>Nombres</span>
            </div>

            <div class="hc-info-row">
              <div class="hc-field" style="width: 34%;">
                <span class="hc-field-label">Edad</span>
                <span class="hc-solid-line">${escapeHtml(ageText)}</span>
              </div>
              <div class="hc-field" style="width: 32%; justify-content: center;">
                <span class="hc-field-label">Raza:</span>
                <span>${renderCircledChoices(raceChoices, record.raceCode)}</span>
              </div>
              <div class="hc-field" style="flex: 1;">
                <span class="hc-field-label">Natural de:</span>
                <span class="hc-solid-line">${escapeHtml(record.naturalDe.trim())}</span>
              </div>
            </div>

            <div class="hc-info-row">
              <div class="hc-field" style="width: 55%;">
                <span class="hc-field-label">Estado Civil:</span>
                <span>${renderCircledChoices(maritalChoices, maritalInitial)}</span>
              </div>
              <div class="hc-field" style="flex: 1;">
                <span class="hc-field-label">Ocupación</span>
                <span class="hc-solid-line">${escapeHtml(patient.occupation?.trim() ?? "")}</span>
              </div>
            </div>

            <div class="hc-info-row">
              <div class="hc-field" style="width: 62%;">
                <span class="hc-field-label">Dirección:</span>
                <span class="hc-solid-line">${escapeHtml(record.address.trim())}</span>
              </div>
            </div>

            <div class="hc-info-row">
              <div class="hc-field" style="width: 58%;">
                <span class="hc-field-label">Fecha de Ingreso:</span>
                <span class="hc-solid-line">${escapeHtml(admissionDateText)}</span>
              </div>
            </div>

            <div class="hc-info-row">
              <div class="hc-field" style="width: 48%;">
                <span class="hc-field-label">Alta:</span>
                <span class="hc-solid-line">${escapeHtml(altaDateText)}</span>
              </div>
              <div class="hc-field" style="flex: 1;">
                <span class="hc-field-label">Defunción:</span>
                <span class="hc-solid-line">${escapeHtml(deathDateText)}</span>
              </div>
            </div>
          </div>

          <table class="hc-table">
            <thead>
              <tr>
                <th style="width: 72%; text-align: left; padding-left: 16mm;">DIAGNOSTICO</th>
                <th style="width: 28%; text-align: center;">CLAVE: CIE-10</th>
              </tr>
            </thead>
            <tbody>
              ${diagnosisRows}
            </tbody>
          </table>

          <div class="hc-oper-header">OPERACIONES</div>

          <table class="hc-table">
            <tbody>
              ${operationRows}
            </tbody>
          </table>

          <div class="hc-footer">
            <div class="hc-conditions">${conditionHtml}</div>
            <div class="hc-signature-wrap">
              <div class="hc-signature-box">
                <div class="hc-signature-line">Firma del Médico Tratante</div>
              </div>
            </div>
          </div>
        </div>

        <div class="hc-cod">Cod. 50020646</div>
      </section>`
          : ""
      }

      ${
        includeSheet2
          ? `<!-- ==================== HOJA 2: EPICRISIS ==================== -->
      <section class="sheet sheet-page-2" aria-label="Hoja 2: Epicrisis">
        <div class="ep-frame">
          <div class="ep-header">
            <div class="ep-title-area">
              <span class="ep-title">EPICRISIS</span>
            </div>
            <div class="ep-ss-hc-box">
              <div class="ep-ss-hc-line"><span>S.S.:</span></div>
              <div class="ep-ss-hc-line"><span>H.C.:</span></div>
            </div>
          </div>

          <div class="ep-body">
            <div>
              <div class="ep-multi-row">
                <div class="ep-inline-group" style="width: 56%;">
                  <span class="ep-label">Fecha de Ingreso:</span>
                  <span class="ep-dot-field">${escapeHtml(admissionDateText)}</span>
                </div>
                <div class="ep-inline-group" style="flex: 1;">
                  <span class="ep-label">Fecha de Alta:</span>
                  <span class="ep-dot-field">${escapeHtml(epicrisisAltaDate)}</span>
                </div>
              </div>

              ${renderInlineDottedSection(
                "Diagnóstico Final:",
                record.finalDiagnosis,
                74,
                92,
                2,
                3,
              )}

              <div class="ep-multi-row" style="margin-top: 2mm;">
                <div class="ep-inline-group" style="width: 54%;">
                  <span class="ep-label">Nombre:</span>
                  <span class="ep-dot-field">${escapeHtml(fullName)}</span>
                </div>
                <div class="ep-inline-group" style="width: 26%;">
                  <span class="ep-label">C.I.</span>
                  <span class="ep-dot-field">${escapeHtml(record.ciValue.trim())}</span>
                </div>
                <div class="ep-inline-group" style="flex: 1;">
                  <span class="ep-label">C:</span>
                  <span class="ep-dot-field">${escapeHtml(patient.bedNumber.trim())}</span>
                </div>
              </div>

              <div class="ep-multi-row">
                <div class="ep-inline-group" style="width: 28%;">
                  <span class="ep-label">Sexo:</span>
                  <span class="ep-dot-field">${escapeHtml(sexLabelPage2)}</span>
                </div>
                <div class="ep-inline-group" style="width: 24%;">
                  <span class="ep-label">Edad:</span>
                  <span class="ep-dot-field">${escapeHtml(ageText)}</span>
                </div>
                <div class="ep-inline-group" style="flex: 1;">
                  <span class="ep-label">Transferido de:</span>
                  <span class="ep-dot-field">${escapeHtml(record.transferredFrom.trim())}</span>
                </div>
              </div>

              ${renderInlineDottedSection(
                "Antecedentes de Importancia:",
                record.importantHistory,
                64,
                92,
                4,
                5,
              )}

              ${renderStackedDottedSection(
                "Historia Clínica (Síntomas, Signos y/o Problemas principales):",
                record.clinicalHistory,
                92,
                4,
                5,
              )}

              ${renderInlineDottedSection(
                "Exámenes Auxiliares:",
                record.auxiliaryExams,
                72,
                92,
                3,
                5,
              )}

              ${renderInlineDottedSection(
                "Evolución (Condición de Alta, problemas pendientes de estudio y/o RP)",
                record.evolution,
                32,
                92,
                4,
                5,
              )}

              ${renderInlineDottedSection(
                "Tratamiento Recibido:",
                record.receivedTreatment,
                70,
                92,
                4,
                5,
              )}

              ${renderStackedDottedSection(
                "Tratamiento Post Alta (medicamento, dosis, duración)",
                record.postDischargeTreatment,
                92,
                3,
                4,
              )}
            </div>

            <div class="ep-bottom-block">
              <div class="ep-multi-row">
                <div class="ep-inline-group" style="width: 33%;">
                  <span class="ep-label">ENF. COMUN:</span>
                  <span class="ep-dot-field ep-x-mark">${record.enfComun ? "X" : ""}</span>
                </div>
                <div class="ep-inline-group" style="width: 33%;">
                  <span class="ep-label">ENF. PROFES.:</span>
                  <span class="ep-dot-field ep-x-mark">${record.enfProfes ? "X" : ""}</span>
                </div>
                <div class="ep-inline-group" style="flex: 1;">
                  <span class="ep-label">ACCID. DE TRAB.</span>
                  <span class="ep-dot-field ep-x-mark">${record.accidTrab ? "X" : ""}</span>
                </div>
              </div>

              <div class="ep-multi-row">
                <div class="ep-inline-group" style="width: 31%;">
                  <span class="ep-label">ALTA:</span>
                  <span class="ep-dot-field">${escapeHtml(record.altaSummary.trim() || epicrisisAltaDate)}</span>
                </div>
                <div class="ep-inline-group" style="width: 37%;">
                  <span class="ep-label">DESCANSO MEDICO:</span>
                  <span class="ep-dot-field">${escapeHtml(record.medicalLeave.trim())}</span>
                </div>
                <div class="ep-inline-group" style="flex: 1;">
                  <span class="ep-label">PROXIMA CITA:</span>
                  <span class="ep-dot-field">${escapeHtml(record.nextAppointment.trim())}</span>
                </div>
              </div>

              <div class="ep-row" style="margin-bottom: 0;">
                <span class="ep-label">TRANSFERENCIA:</span>
                <span class="ep-dot-field">${escapeHtml(record.transferencia.trim())}</span>
              </div>
            </div>
          </div>
        </div>
      </section>`
          : ""
      }
    </div>
  </body>
</html>`;
}

export function printEpicrisisHtml(html: string): void {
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
    }, 350);
  };

  win.onafterprint = cleanup;

  const triggerPrint = () => {
    win.focus();
    win.print();
  };

  // Esperar a que el logo institucional cargue antes de lanzar la impresión
  const images = Array.from(doc.images);
  if (images.length === 0 || images.every((img) => img.complete)) {
    setTimeout(triggerPrint, 180);
  } else {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      setTimeout(triggerPrint, 120);
    };
    images.forEach((img) => {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
    setTimeout(done, 1200);
  }
}
