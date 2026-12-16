import { formatDateDMY, formatShortDateDM } from "@/lib/dates";
import type { HcExportScope } from "@/lib/hcIngresoWordExport";
import { getPatientFullName } from "@/lib/patient";
import {
  formatBioFunctionField,
  formatYesNoField,
  type HcIngresoRecord,
} from "@/types/hcIngreso";
import type { Patient } from "@/types/patient";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderMultiline(value: string): string {
  const clean = value.trim();
  if (!clean) return '<p class="body-p">—</p>';
  return clean
    .split(/\r?\n/)
    .map((line) => `<p class="body-p">${escapeHtml(line) || "&nbsp;"}</p>`)
    .join("");
}

function renderBullet(bullet: string, label: string, value: string): string {
  return `<div class="bullet-p"><span class="b-mark">${bullet}</span><span class="b-lbl">${escapeHtml(label)}</span><span class="b-col">:</span><span class="b-val">${escapeHtml(value.trim() || "—")}</span></div>`;
}

function renderInlineBullet(
  bullet: string,
  label: string,
  value: string,
): string {
  return `<p class="bullet-inline"><span class="b-mark">${bullet}</span> <strong>${escapeHtml(label)}:</strong> ${escapeHtml(value.trim() || "—")}</p>`;
}

function renderHcSheetHtml(
  patient: Patient,
  record: HcIngresoRecord,
  includeImages = true,
): string {
  const creationFormatted = [
    record.creationDate ? formatDateDMY(record.creationDate) : "",
    record.creationTime ? `${record.creationTime} h` : "",
  ]
    .filter(Boolean)
    .join("  ");

  const languageText =
    record.language === "OTRO"
      ? record.languageOther.trim() || "OTRO"
      : record.language;

  const religionText =
    record.religion === "OTRO"
      ? record.religionOther.trim() || "OTRO"
      : record.religion;

  const admissionModeText = [
    record.admissionMode,
    record.admissionModeDetail.trim(),
  ]
    .filter(Boolean)
    .join(" — ");

  const vs = record.vitalSigns;
  const reg = record.regionalExam;

  const validLabs = record.auxiliaryLabs.filter((item) => item.result.trim());
  let labsHtml = '<p class="body-p">Sin resultados registrados.</p>';
  if (validLabs.length > 0) {
    const grouped = new Map<string, typeof validLabs>();
    for (const item of validLabs) {
      const cat = (item.category || "OTRO").toUpperCase();
      const arr = grouped.get(cat) ?? [];
      arr.push(item);
      grouped.set(cat, arr);
    }
    labsHtml = Array.from(grouped.entries())
      .map(([cat, items]) => {
        const lines = items
          .map((entry) => {
            const d = entry.date
              ? `<strong>(${escapeHtml(formatShortDateDM(entry.date))}):</strong> `
              : "";
            return `<p class="body-p">${d}${escapeHtml(entry.result.trim())}</p>`;
          })
          .join("");
        return `<p class="sub-cat">[${escapeHtml(cat)}]</p>${lines}`;
      })
      .join("");
  }

  const validImgs = record.auxiliaryImages.filter(
    (item) => item.findings.trim() || item.imageDataUrl,
  );
  const imgsHtml =
    validImgs.length === 0
      ? '<p class="body-p">Sin estudios de imágenes registrados.</p>'
      : validImgs
          .map((img) => {
            const d = img.date ? `(${formatDateDMY(img.date)}) ` : "";
            const m = img.modality ? `${img.modality}: ` : "";
            const photoHtml =
              includeImages && img.imageDataUrl
                ? `<div style="margin: 6px 0 8px 0;"><img src="${img.imageDataUrl}" alt="${escapeHtml(img.imageName || "Imagen de estudio")}" style="max-width: 240px; max-height: 160px; object-fit: contain; border: 1px solid #cbd5e1; border-radius: 4px;" /></div>`
                : "";
            return `<p class="body-p"><strong>${escapeHtml(d + m)}</strong>${escapeHtml(img.findings.trim())}</p>${photoHtml}`;
          })
          .join("");

  const validDiags = record.diagnoses.filter(
    (d) => d.diagnosis.trim() || d.cie10.trim(),
  );
  const diagRowsHtml = (
    validDiags.length > 0
      ? validDiags
      : [{ id: "empty", diagnosis: "", cie10: "" }]
  )
    .map(
      (row, idx) => `
      <tr>
        <td>${idx + 1}. ${escapeHtml(row.diagnosis.trim())}</td>
        <td class="center bold">${escapeHtml(row.cie10.trim().toUpperCase())}</td>
      </tr>`,
    )
    .join("");

  const validPlan = record.workPlan.filter((item) => item.description.trim());
  const planHtml =
    validPlan.length === 0
      ? '<p class="body-p">—</p>'
      : validPlan
          .map((item) => {
            const d = item.date ? ` (${formatShortDateDM(item.date)})` : "";
            return `<p class="bullet-p"><span class="b-mark">-</span> ${escapeHtml(item.description.trim() + d)}</p>`;
          })
          .join("");

  const validTreatments = record.treatments.filter((item) =>
    item.indication.trim(),
  );
  const treatmentsHtml =
    validTreatments.length === 0
      ? '<p class="body-p">—</p>'
      : validTreatments
          .map(
            (item, idx) =>
              `<p class="bullet-p"><strong>${idx + 1}.</strong> ${escapeHtml(item.indication.trim())}</p>`,
          )
          .join("");

  const signatureLines: string[] = [];
  if (record.showPerformedBy) {
    signatureLines.push(
      `<p><strong><u>REALIZADO POR:</u></strong> ${escapeHtml(record.performedBy.trim() || "____________________")}</p>`,
    );
  }
  if (record.showInChargeOf) {
    signatureLines.push(
      `<p><strong><u>A CARGO DE:</u></strong> ${escapeHtml(record.inChargeOf.trim() || "____________________")}</p>`,
    );
  }

  const signaturesHtml =
    signatureLines.length > 0
      ? `
      <div class="signatures">
        ${signatureLines.join("\n        ")}
      </div>`
      : "";

  return `
    <section class="sheet">
      <div class="doc-header">
        <div class="hosp">${escapeHtml(record.hospitalName)}</div>
        <div class="serv">${escapeHtml(record.serviceName)}</div>
        <div class="title">HISTORIA CLÍNICA</div>
      </div>

      <p class="creation-line"><strong>FECHA Y HORA DE CONFECCIÓN:</strong> ${escapeHtml(creationFormatted || "—")}</p>

      <table class="id-table">
        <tbody>
          <tr class="val-row">
            <td>${escapeHtml((record.paternalLastName || patient.paternalLastName || "").toUpperCase())}</td>
            <td>${escapeHtml((record.maternalLastName || patient.maternalLastName || "").toUpperCase())}</td>
            <td>${escapeHtml((record.firstName || patient.firstName || "").toUpperCase())}</td>
            <td>${escapeHtml(record.hclNumber.trim())}</td>
            <td>${escapeHtml(record.dniNumber.trim())}</td>
            <td>${escapeHtml(record.section.trim().toUpperCase())}</td>
            <td>${escapeHtml(record.bedLabel.trim().toUpperCase())}</td>
          </tr>
          <tr class="lbl-row">
            <td>APELLIDO PATERNO</td>
            <td>APELLIDO MATERNO</td>
            <td>NOMBRES</td>
            <td>HCL</td>
            <td>DNI</td>
            <td>SECCIÓN</td>
            <td>CAMA</td>
          </tr>
        </tbody>
      </table>

      <h3 class="sec-h">I. ANAMNESIS:</h3>
      <h4 class="sub-h">DATOS DE FILIACIÓN:</h4>
      ${renderBullet("▪", "EDAD", record.age)}
      ${renderBullet("▪", "SEXO", record.sex)}
      ${renderBullet("▪", "RAZA", record.race)}
      ${renderBullet("▪", "IDIOMA", languageText)}
      ${renderBullet("▪", "LUGAR DE NACIMIENTO", record.birthPlace)}
      ${renderBullet("▪", "LUGAR DE PROCEDENCIA", record.originPlace)}
      ${renderBullet("▪", "RELIGIÓN", religionText)}
      ${renderBullet("▪", "ESTADO CIVIL", record.maritalStatus)}
      ${renderBullet("▪", "GRADO DE INSTRUCCIÓN", record.educationLevel)}
      ${renderBullet("▪", "OCUPACIÓN", record.occupation)}
      ${renderBullet("▪", "DIRECCIÓN", record.address)}
      ${renderBullet("▪", "FECHA DE INGRESO EMG", record.emgAdmissionDate ? formatDateDMY(record.emgAdmissionDate) : "")}
      ${renderBullet("▪", "FECHA DE INGRESO 2BE", record.wardAdmissionDate ? formatDateDMY(record.wardAdmissionDate) : "")}
      ${renderBullet("▪", "FORMA DE INGRESO", admissionModeText)}
      ${renderBullet("▪", "PERSONA RESPONSABLE", record.responsiblePerson)}
      ${renderBullet("▪", "TELÉFONO DE CONTACTO", record.contactPhone)}

      <h4 class="sub-h">ENFERMEDAD ACTUAL:</h4>
      ${renderBullet("▪", "TIPO DE ANAMNESIS", record.anamnesisType)}
      ${renderBullet("▪", "TIEMPO DE ENFERMEDAD", record.illnessDuration)}
      ${renderBullet("▪", "FORMA DE INICIO", record.onsetMode)}
      ${renderBullet("▪", "CURSO", record.course)}
      ${renderBullet("▪", "SIGNOS Y SÍNTOMAS PRINCIPALES", record.mainSymptoms)}
      <p class="block-lbl">RELATO CRONOLÓGICO DEL CUADRO ACTUAL:</p>
      ${renderMultiline(record.chronologicalStory)}
      <p class="block-lbl">AMPLIACIÓN DE LA ANAMNESIS:</p>
      ${renderMultiline(record.anamnesisExpansion)}

      <h4 class="sub-h">1.1 FUNCIONES BIOLÓGICAS</h4>
      ${renderBullet("▪", "APETITO", formatBioFunctionField(record.biologicalFunctions.appetite))}
      ${renderBullet("▪", "SED", formatBioFunctionField(record.biologicalFunctions.thirst))}
      ${renderBullet("▪", "ORINA", formatBioFunctionField(record.biologicalFunctions.urine))}
      ${renderBullet("▪", "DEPOSICIONES", formatBioFunctionField(record.biologicalFunctions.stool))}
      ${renderBullet("▪", "SUEÑO", formatBioFunctionField(record.biologicalFunctions.sleep))}
      ${renderBullet("▪", "PESO", formatBioFunctionField(record.biologicalFunctions.weight))}

      <h4 class="sub-h">ANTECEDENTES GENERALES:</h4>
      ${renderInlineBullet("●", "VIVIENDA", record.generalHistory.housing)}
      ${renderInlineBullet("●", "ALIMENTACIÓN", record.generalHistory.diet)}
      ${renderInlineBullet("●", "CONSUMO DE ALCOHOL", formatYesNoField(record.generalHistory.alcohol))}
      ${renderInlineBullet("●", "TABACO", formatYesNoField(record.generalHistory.tobacco))}
      ${renderInlineBullet("●", "CONSUMO DE DROGAS ILEGALES", formatYesNoField(record.generalHistory.illegalDrugs))}
      ${renderInlineBullet("●", "VIAJES RECIENTES", formatYesNoField(record.generalHistory.recentTravel))}
      ${renderInlineBullet("●", "INMUNIZACIONES RECIENTES", formatYesNoField(record.generalHistory.recentImmunizations))}

      <h4 class="sub-h">ANTECEDENTES PATOLÓGICOS:</h4>
      ${renderInlineBullet("●", "ESTADO BASAL", record.pathologicalHistory.basalState)}
      ${renderInlineBullet("●", "ENFERMEDADES CONGÉNITAS", formatYesNoField(record.pathologicalHistory.congenitalDiseases))}
      ${renderInlineBullet("●", "ENFERMEDADES DE LA INFANCIA", formatYesNoField(record.pathologicalHistory.childhoodDiseases))}
      ${renderInlineBullet("●", "ENFERMEDADES EN LA ADULTEZ", record.pathologicalHistory.adultDiseases)}
      ${renderInlineBullet("●", "CIRUGÍA", record.pathologicalHistory.surgeries)}
      ${record.pathologicalHistory.habitualMedication.trim() ? renderInlineBullet("●", "MEDICACIÓN HABITUAL", record.pathologicalHistory.habitualMedication) : ""}
      ${renderInlineBullet("●", "ANTECEDENTES FAMILIARES", formatYesNoField(record.pathologicalHistory.familyHistory))}
      ${renderInlineBullet("●", "ALERGIA A FÁRMACOS", formatYesNoField(record.pathologicalHistory.drugAllergies))}
      ${renderInlineBullet("●", "TRANSFUSIONES SANGUÍNEAS", formatYesNoField(record.pathologicalHistory.bloodTransfusions))}
      ${renderInlineBullet("●", "CONTACTO TBC", formatYesNoField(record.pathologicalHistory.tbcContact))}
      ${renderInlineBullet("●", "CONDUCTA DE RIESGO", formatYesNoField(record.pathologicalHistory.riskBehavior))}

      <h3 class="sec-h">II. EXAMEN FÍSICO:</h3>
      <p class="block-lbl">II.1. SIGNOS VITALES:</p>
      <p class="vitals-line">
        <strong>PA:</strong> ${escapeHtml(vs.pa || "___")} &nbsp;&nbsp;
        <strong>FC:</strong> ${escapeHtml(vs.fc || "___")} &nbsp;&nbsp;
        <strong>FR:</strong> ${escapeHtml(vs.fr || "___")} &nbsp;&nbsp;
        <strong>T°:</strong> ${escapeHtml(vs.temp || "___")} ; &nbsp;&nbsp;
        <strong>SAT O<sub>2</sub>:</strong> ${escapeHtml(vs.satO2 || "___")} &nbsp;&nbsp;
        <strong>FIO<sub>2</sub>:</strong> ${escapeHtml(vs.fio2 || "___")}
      </p>

      <p class="block-lbl">II.2. EXAMEN GENERAL:</p>
      ${renderMultiline(record.generalExam)}

      <p class="block-lbl">II.3. EXAMEN REGIONAL:</p>
      <p class="reg-h">a) PIEL, TCSC Y FANERAS:</p>
      ${renderInlineBullet("▪", "PIEL", reg.skin)}
      ${renderInlineBullet("▪", "TCSC", reg.tcsc)}
      ${renderInlineBullet("▪", "MUCOSAS", reg.mucosa)}
      ${renderInlineBullet("▪", "SISTEMA LINFÁTICO", reg.lymphatic)}
      ${renderInlineBullet("▪", "OSTEOMUSCULAR", reg.osteomuscular)}

      <p class="reg-h">b) CABEZA:</p>
      ${renderInlineBullet("▪", "CRÁNEO", reg.cranium)}
      ${renderInlineBullet("▪", "OJOS", reg.eyes)}
      ${renderInlineBullet("▪", "NARIZ", reg.nose)}
      ${renderInlineBullet("▪", "OÍDO", reg.ears)}
      ${renderInlineBullet("▪", "BOCA", reg.mouth)}
      ${renderInlineBullet("▪", "OROFARINGE", reg.oropharynx)}

      <p class="reg-h">c) TÓRAX Y PULMONES:</p>
      ${renderInlineBullet("▪", "INSPECCIÓN", reg.thoraxInspection)}
      ${renderInlineBullet("▪", "PERCUSIÓN", reg.thoraxPercussion)}
      ${renderInlineBullet("▪", "AUSCULTACIÓN", reg.thoraxAuscultation)}

      <p class="reg-h">d) APARATO CARDIOVASCULAR:</p>
      ${renderInlineBullet("▪", "INSPECCIÓN", reg.cardioInspection)}
      ${renderInlineBullet("▪", "AUSCULTACIÓN", reg.cardioAuscultation)}

      <p class="reg-h">e) ABDOMEN:</p>
      ${renderInlineBullet("▪", "INSPECCIÓN", reg.abdomenInspection)}
      ${renderInlineBullet("▪", "AUSCULTACIÓN", reg.abdomenAuscultation)}
      ${renderInlineBullet("▪", "PALPACIÓN", reg.abdomenPalpation)}
      ${renderInlineBullet("▪", "PERCUSIÓN", reg.abdomenPercussion)}

      <p class="reg-h">f) EXAMEN NEUROLÓGICO:</p>
      ${renderInlineBullet("▪", "CONCIENCIA", reg.neuroConsciousness)}
      ${renderInlineBullet("▪", "SENSIBILIDAD", reg.neuroSensitivity)}
      ${renderInlineBullet("▪", "FUERZA MUSCULAR", reg.neuroMotorStrength)}
      ${renderInlineBullet("▪", "SIGNOS MENÍNGEOS", reg.neuroMeningeal)}

      <p class="reg-h">g) APARATO GENITOURINARIO:</p>
      ${renderInlineBullet("▪", "PUÑO PERCUSIÓN LUMBAR", reg.guPpl)}
      ${renderInlineBullet("▪", "PUNTOS DOLOROSOS RENOURETERALES", reg.guPrru)}
      ${renderInlineBullet("▪", "PUNTOS COSTOVERTEBRALES", reg.guPcv)}

      <h3 class="sec-h">III. EXÁMENES AUXILIARES:</h3>
      <p class="block-lbl">LABORATORIOS:</p>
      ${labsHtml}
      <p class="block-lbl">IMÁGENES:</p>
      ${imgsHtml}

      <h3 class="sec-h">IV. DIAGNÓSTICOS:</h3>
      <table class="dx-table">
        <thead>
          <tr>
            <th>DIAGNÓSTICO</th>
            <th class="center">CIE-10</th>
          </tr>
        </thead>
        <tbody>
          ${diagRowsHtml}
        </tbody>
      </table>

      <h3 class="sec-h no-ul">V. PLAN DE TRABAJO:</h3>
      ${planHtml}

      <h3 class="sec-h">VI. TRATAMIENTO:</h3>
      ${treatmentsHtml}

      ${signaturesHtml}
    </section>
  `;
}

function renderAdmissionNoteHtml(record: HcIngresoRecord): string {
  const note = record.admissionNote;
  const inlineFields: [string, string][] = [
    ["ANTECEDENTES MÉDICOS", note.medicalHistory],
    ["ANTECEDENTES QUIRÚRGICOS", note.surgicalHistory],
    ["MED. HABITUAL", note.habitualMedication],
    ["RAMS", note.rams],
    ["FIE", note.fie],
    ["FI2BE", note.fi2be],
    ["TIEMPO DE ENFERMEDAD", note.te],
    ["CURSO", note.course],
  ];

  return `
    <section class="sheet">
      <p class="note-header">NOTA DE INGRESO:</p>
      <p class="note-header">${escapeHtml(note.headerLine.trim() || "MED INT 5 - 2BE")}</p>
      ${note.physiciansLine.trim() ? `<p class="note-docs">${escapeHtml(note.physiciansLine.trim())}</p>` : ""}

      ${inlineFields
        .map(
          ([label, value]) =>
            `<p class="body-p"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value.trim() || "—")}</p>`,
        )
        .join("")}

      <p class="block-lbl">RELATO:</p>
      ${renderMultiline(note.story)}

      <p class="block-lbl">EXAMEN FÍSICO:</p>
      ${renderMultiline(note.physicalExamSummary)}

      <p class="block-lbl">EXÁMENES AUXILIARES:</p>
      ${renderMultiline(note.auxiliaryExamsSummary)}

      <p class="block-lbl">${escapeHtml(note.diagnosesHeader.trim() || "DIAGNÓSTICOS:")}</p>
      ${renderMultiline(note.diagnosesSummary)}

      <p class="block-lbl">PLAN:</p>
      ${renderMultiline(note.planSummary)}

      <p class="block-lbl">RP.:</p>
      ${renderMultiline(note.rpSummary)}
    </section>
  `;
}

export function generateHcIngresoPrintableHtml(
  patient: Patient,
  record: HcIngresoRecord,
  options: {
    previewMode?: boolean;
    scope?: HcExportScope;
    includeImages?: boolean;
  } = {},
): string {
  const previewMode = options.previewMode ?? false;
  const scope = options.scope ?? "both";
  const includeImages = options.includeImages ?? true;
  const fullName = getPatientFullName(patient);

  const parts: string[] = [];
  if (scope === "hc" || scope === "both") {
    parts.push(renderHcSheetHtml(patient, record, includeImages));
  }
  if (scope === "nota" || scope === "both") {
    parts.push(renderAdmissionNoteHtml(record));
  }

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>HCL de Ingreso - ${escapeHtml(fullName)}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm 18mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: ${previewMode ? "20px" : "0"};
      background: ${previewMode ? "#e5e7eb" : "#ffffff"};
      color: #000000;
      font-family: "Arial Narrow", Arial, Helvetica, sans-serif;
      font-size: 11pt;
      line-height: 1.38;
    }
    .sheet {
      background: #ffffff;
      width: ${previewMode ? "210mm" : "100%"};
      min-height: ${previewMode ? "297mm" : "auto"};
      margin: ${previewMode ? "0 auto 24px auto" : "0"};
      padding: ${previewMode ? "18mm 20mm" : "0"};
      ${previewMode ? "box-shadow: 0 4px 20px rgba(0,0,0,0.12);" : ""}
      page-break-after: always;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .sheet:last-child { page-break-after: auto; }
    .doc-header { text-align: center; margin-bottom: 12px; }
    .doc-header .hosp { font-size: 12pt; font-weight: 700; text-decoration: underline; }
    .doc-header .serv { font-size: 11.5pt; font-weight: 700; margin-top: 2px; }
    .doc-header .title { font-size: 13pt; font-weight: 700; margin-top: 4px; letter-spacing: 0.04em; }
    .creation-line { margin: 8px 0 8px 0; font-size: 10.5pt; }
    .id-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10pt; }
    .id-table td { border: 1px solid #222; text-align: center; padding: 5px 4px; }
    .id-table .val-row td { font-weight: 700; min-height: 24px; }
    .id-table .lbl-row td { background: #efefef; font-weight: 700; font-size: 9pt; }
    .sec-h { font-size: 12pt; font-weight: 700; text-decoration: underline; margin: 12px 0 5px 24px; }
    .sec-h.no-ul { text-decoration: none; }
    .sub-h { font-size: 11pt; font-weight: 700; text-decoration: underline; margin: 10px 0 4px 0; }
    .reg-h { font-size: 11pt; font-weight: 700; margin: 8px 0 3px 16px; }
    .block-lbl { font-size: 11pt; font-weight: 700; margin: 8px 0 3px 0; }
    .sub-cat { font-size: 11pt; font-weight: 700; margin: 6px 0 2px 0; }
    .bullet-p {
      display: grid;
      grid-template-columns: 16px 215px 12px 1fr;
      align-items: start;
      margin: 2px 0 2px 34px;
    }
    .b-mark { font-weight: 700; }
    .b-lbl { font-weight: 700; padding-right: 6px; }
    .b-col { font-weight: 400; text-align: left; }
    .b-val { text-align: justify; overflow-wrap: anywhere; word-break: break-word; }
    .bullet-inline { margin: 2px 0 2px 34px; text-indent: -14px; text-align: justify; overflow-wrap: anywhere; word-break: break-word; }
    .body-p { margin: 2px 0; text-align: justify; overflow-wrap: anywhere; word-break: break-word; }
    .vitals-line { text-align: center; border: 1px solid #ccc; padding: 6px 8px; margin: 4px 0 8px 0; font-size: 10.5pt; }
    .dx-table { width: 100%; border-collapse: collapse; margin: 6px 0 10px 0; font-size: 10pt; }
    .dx-table th, .dx-table td { border: 1px solid #222; padding: 5px 8px; text-align: left; }
    .dx-table th { background: #efefef; font-weight: 700; font-size: 10pt; }
    .center { text-align: center !important; }
    .bold { font-weight: 700; }
    .signatures { margin-top: 24px; text-align: right; font-size: 10.5pt; }
    .signatures p { margin: 4px 0; }
    .note-header { font-size: 12pt; font-weight: 700; margin: 0 0 2px 0; }
    .note-docs { font-size: 11pt; font-weight: 700; margin: 0 0 10px 0; }
  </style>
</head>
<body>
  ${parts.join("")}
</body>
</html>`;
}

export function printHcIngresoHtml(html: string): void {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 600);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };
}
