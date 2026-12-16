import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TabStopType,
  TextRun,
  UnderlineType,
  WidthType,
} from "docx";
import { formatDateDMY, formatShortDateDM } from "@/lib/dates";
import { getPatientFullName } from "@/lib/patient";
import {
  formatBioFunctionField,
  formatYesNoField,
  type HcIngresoRecord,
} from "@/types/hcIngreso";
import type { Patient } from "@/types/patient";

export type HcExportScope = "hc" | "nota" | "both";

const FONT_NAME = "Arial Narrow";
const BODY_SIZE = 22; // 11pt
const HEADING_SIZE = 24; // 12pt
const SMALL_SIZE = 20; // 10pt

function run(
  text: string,
  options?: {
    bold?: boolean;
    underline?: boolean;
    size?: number;
    italics?: boolean;
  },
): TextRun {
  return new TextRun({
    text,
    font: FONT_NAME,
    size: options?.size ?? BODY_SIZE,
    bold: options?.bold,
    italics: options?.italics,
    underline: options?.underline ? { type: UnderlineType.SINGLE } : undefined,
    color: "000000",
  });
}

function sectionTitle(text: string, underline = true): Paragraph {
  return new Paragraph({
    spacing: { before: 180, after: 80 },
    indent: { left: 360 },
    children: [run(text, { bold: true, underline, size: HEADING_SIZE })],
  });
}

function subSectionTitle(text: string, underline = true): Paragraph {
  return new Paragraph({
    spacing: { before: 140, after: 60 },
    children: [run(text, { bold: true, underline, size: BODY_SIZE })],
  });
}

function bulletField(
  bullet: string,
  label: string,
  value: string,
  indentLeft = 720,
): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 50 },
    indent: { left: indentLeft, hanging: 240 },
    tabStops: [{ type: TabStopType.LEFT, position: 4320 }],
    children: [
      run(`${bullet}   `, { bold: true }),
      run(label, { bold: true }),
      run("\t: "),
      run(value.trim() || "—"),
    ],
  });
}

function inlineBulletField(
  bullet: string,
  label: string,
  value: string,
  indentLeft = 720,
): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 50 },
    indent: { left: indentLeft, hanging: 240 },
    children: [
      run(`${bullet}   `, { bold: true }),
      run(`${label}: `, { bold: true }),
      run(value.trim() || "—"),
    ],
  });
}

function multiLineParagraphs(text: string, indentLeft = 0): Paragraph[] {
  const clean = text.trim();
  if (!clean) {
    return [
      new Paragraph({
        spacing: { after: 60 },
        indent: indentLeft ? { left: indentLeft } : undefined,
        children: [run("—")],
      }),
    ];
  }
  return clean.split(/\r?\n/).map(
    (line) =>
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 50 },
        indent: indentLeft ? { left: indentLeft } : undefined,
        children: [run(line)],
      }),
  );
}

const THIN_BORDER = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: "333333",
};

const ALL_BORDERS = {
  top: THIN_BORDER,
  bottom: THIN_BORDER,
  left: THIN_BORDER,
  right: THIN_BORDER,
};

function buildPatientIdTable(patient: Patient, record: HcIngresoRecord): Table {
  const columns: { label: string; value: string; widthPct: number }[] = [
    {
      label: "APELLIDO PATERNO",
      value: (
        record.paternalLastName ||
        patient.paternalLastName ||
        ""
      ).toUpperCase(),
      widthPct: 17,
    },
    {
      label: "APELLIDO MATERNO",
      value: (
        record.maternalLastName ||
        patient.maternalLastName ||
        ""
      ).toUpperCase(),
      widthPct: 17,
    },
    {
      label: "NOMBRES",
      value: (record.firstName || patient.firstName || "").toUpperCase(),
      widthPct: 20,
    },
    {
      label: "HCL",
      value: record.hclNumber.trim(),
      widthPct: 11,
    },
    {
      label: "DNI",
      value: record.dniNumber.trim(),
      widthPct: 12,
    },
    {
      label: "SECCIÓN",
      value: record.section.trim().toUpperCase(),
      widthPct: 12,
    },
    {
      label: "CAMA",
      value: record.bedLabel.trim().toUpperCase(),
      widthPct: 11,
    },
  ];

  const valuesRow = new TableRow({
    children: columns.map(
      (col) =>
        new TableCell({
          width: { size: col.widthPct, type: WidthType.PERCENTAGE },
          borders: ALL_BORDERS,
          margins: { top: 80, bottom: 80, left: 60, right: 60 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                run(col.value || " ", { bold: true, size: SMALL_SIZE }),
              ],
            }),
          ],
        }),
    ),
  });

  const headersRow = new TableRow({
    children: columns.map(
      (col) =>
        new TableCell({
          width: { size: col.widthPct, type: WidthType.PERCENTAGE },
          borders: ALL_BORDERS,
          shading: {
            type: ShadingType.CLEAR,
            color: "auto",
            fill: "EFEFEF",
          },
          margins: { top: 60, bottom: 60, left: 60, right: 60 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [run(col.label, { bold: true, size: SMALL_SIZE })],
            }),
          ],
        }),
    ),
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [valuesRow, headersRow],
  });
}

function buildDiagnosesTable(record: HcIngresoRecord): Table {
  const validRows = record.diagnoses.filter(
    (item) => item.diagnosis.trim() || item.cie10.trim(),
  );
  const rowsToRender =
    validRows.length > 0
      ? validRows
      : [{ id: "empty", diagnosis: "", cie10: "" }];

  const headerRow = new TableRow({
    children: [
      new TableCell({
        width: { size: 80, type: WidthType.PERCENTAGE },
        borders: ALL_BORDERS,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: "EFEFEF" },
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [
          new Paragraph({
            children: [run("DIAGNÓSTICO", { bold: true, size: SMALL_SIZE })],
          }),
        ],
      }),
      new TableCell({
        width: { size: 20, type: WidthType.PERCENTAGE },
        borders: ALL_BORDERS,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: "EFEFEF" },
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [run("CIE-10", { bold: true, size: SMALL_SIZE })],
          }),
        ],
      }),
    ],
  });

  const dataRows = rowsToRender.map(
    (row, idx) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 80, type: WidthType.PERCENTAGE },
            borders: ALL_BORDERS,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [
                  run(
                    row.diagnosis.trim()
                      ? `${idx + 1}. ${row.diagnosis.trim()}`
                      : `${idx + 1}. `,
                    { size: BODY_SIZE },
                  ),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 20, type: WidthType.PERCENTAGE },
            borders: ALL_BORDERS,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  run(row.cie10.trim().toUpperCase(), {
                    bold: true,
                    size: BODY_SIZE,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...dataRows],
  });
}

function detectDocxImageType(
  dataUrl: string,
): "jpg" | "png" | "gif" | "bmp" {
  const header = dataUrl.slice(0, 40).toLowerCase();
  if (header.includes("image/jpeg") || header.includes("image/jpg")) {
    return "jpg";
  }
  if (header.includes("image/gif")) return "gif";
  if (header.includes("image/bmp")) return "bmp";
  return "png";
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  try {
    const base64 = dataUrl.split(",")[1];
    if (!base64) return null;
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function buildHcSheetChildren(
  patient: Patient,
  record: HcIngresoRecord,
  includeImages = true,
): (Paragraph | Table)[] {
  const children: (Paragraph | Table)[] = [];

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

  // Encabezado institucional
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        run(record.hospitalName, {
          bold: true,
          underline: true,
          size: HEADING_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [run(record.serviceName, { bold: true, size: HEADING_SIZE })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: [run("HISTORIA CLÍNICA", { bold: true, size: 26 })],
    }),
    new Paragraph({
      spacing: { after: 100 },
      children: [
        run("FECHA Y HORA DE CONFECCIÓN: ", { bold: true }),
        run(creationFormatted || "—"),
      ],
    }),
    buildPatientIdTable(patient, record),
  );

  // I. ANAMNESIS
  children.push(
    sectionTitle("I. ANAMNESIS:"),
    subSectionTitle("DATOS DE FILIACIÓN:"),
    bulletField("▪", "EDAD", record.age),
    bulletField("▪", "SEXO", record.sex),
    bulletField("▪", "RAZA", record.race),
    bulletField("▪", "IDIOMA", languageText),
    bulletField("▪", "LUGAR DE NACIMIENTO", record.birthPlace),
    bulletField("▪", "LUGAR DE PROCEDENCIA", record.originPlace),
    bulletField("▪", "RELIGIÓN", religionText),
    bulletField("▪", "ESTADO CIVIL", record.maritalStatus),
    bulletField("▪", "GRADO DE INSTRUCCIÓN", record.educationLevel),
    bulletField("▪", "OCUPACIÓN", record.occupation),
    bulletField("▪", "DIRECCIÓN", record.address),
    bulletField(
      "▪",
      "FECHA DE INGRESO EMG",
      record.emgAdmissionDate ? formatDateDMY(record.emgAdmissionDate) : "",
    ),
    bulletField(
      "▪",
      "FECHA DE INGRESO 2BE",
      record.wardAdmissionDate ? formatDateDMY(record.wardAdmissionDate) : "",
    ),
    bulletField("▪", "FORMA DE INGRESO", admissionModeText),
    bulletField("▪", "PERSONA RESPONSABLE", record.responsiblePerson),
    bulletField("▪", "TELÉFONO DE CONTACTO", record.contactPhone),
  );

  // ENFERMEDAD ACTUAL
  children.push(
    subSectionTitle("ENFERMEDAD ACTUAL:"),
    bulletField("▪", "TIPO DE ANAMNESIS", record.anamnesisType),
    bulletField("▪", "TIEMPO DE ENFERMEDAD", record.illnessDuration),
    bulletField("▪", "FORMA DE INICIO", record.onsetMode),
    bulletField("▪", "CURSO", record.course),
    bulletField("▪", "SIGNOS Y SÍNTOMAS PRINCIPALES", record.mainSymptoms),
    new Paragraph({
      spacing: { before: 100, after: 40 },
      children: [run("RELATO CRONOLÓGICO DEL CUADRO ACTUAL:", { bold: true })],
    }),
    ...multiLineParagraphs(record.chronologicalStory),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [run("AMPLIACIÓN DE LA ANAMNESIS:", { bold: true })],
    }),
    ...multiLineParagraphs(record.anamnesisExpansion),
  );

  // 1.1 FUNCIONES BIOLÓGICAS
  children.push(
    subSectionTitle("1.1 FUNCIONES BIOLÓGICAS"),
    bulletField(
      "▪",
      "APETITO",
      formatBioFunctionField(record.biologicalFunctions.appetite),
    ),
    bulletField(
      "▪",
      "SED",
      formatBioFunctionField(record.biologicalFunctions.thirst),
    ),
    bulletField(
      "▪",
      "ORINA",
      formatBioFunctionField(record.biologicalFunctions.urine),
    ),
    bulletField(
      "▪",
      "DEPOSICIONES",
      formatBioFunctionField(record.biologicalFunctions.stool),
    ),
    bulletField(
      "▪",
      "SUEÑO",
      formatBioFunctionField(record.biologicalFunctions.sleep),
    ),
    bulletField(
      "▪",
      "PESO",
      formatBioFunctionField(record.biologicalFunctions.weight),
    ),
  );

  // ANTECEDENTES GENERALES
  children.push(
    subSectionTitle("ANTECEDENTES GENERALES:"),
    inlineBulletField("●", "VIVIENDA", record.generalHistory.housing),
    inlineBulletField("●", "ALIMENTACIÓN", record.generalHistory.diet),
    inlineBulletField(
      "●",
      "CONSUMO DE ALCOHOL",
      formatYesNoField(record.generalHistory.alcohol),
    ),
    inlineBulletField("●", "TABACO", formatYesNoField(record.generalHistory.tobacco)),
    inlineBulletField(
      "●",
      "CONSUMO DE DROGAS ILEGALES",
      formatYesNoField(record.generalHistory.illegalDrugs),
    ),
    inlineBulletField(
      "●",
      "VIAJES RECIENTES",
      formatYesNoField(record.generalHistory.recentTravel),
    ),
    inlineBulletField(
      "●",
      "INMUNIZACIONES RECIENTES",
      formatYesNoField(record.generalHistory.recentImmunizations),
    ),
  );

  // ANTECEDENTES PATOLÓGICOS
  children.push(
    subSectionTitle("ANTECEDENTES PATOLÓGICOS:"),
    inlineBulletField("●", "ESTADO BASAL", record.pathologicalHistory.basalState),
    inlineBulletField(
      "●",
      "ENFERMEDADES CONGÉNITAS",
      formatYesNoField(record.pathologicalHistory.congenitalDiseases),
    ),
    inlineBulletField(
      "●",
      "ENFERMEDADES DE LA INFANCIA",
      formatYesNoField(record.pathologicalHistory.childhoodDiseases),
    ),
    inlineBulletField(
      "●",
      "ENFERMEDADES EN LA ADULTEZ",
      record.pathologicalHistory.adultDiseases,
    ),
    inlineBulletField("●", "CIRUGÍA", record.pathologicalHistory.surgeries),
  );

  if (record.pathologicalHistory.habitualMedication.trim()) {
    children.push(
      inlineBulletField(
        "●",
        "MEDICACIÓN HABITUAL",
        record.pathologicalHistory.habitualMedication,
      ),
    );
  }

  children.push(
    inlineBulletField(
      "●",
      "ANTECEDENTES FAMILIARES",
      formatYesNoField(record.pathologicalHistory.familyHistory),
    ),
    inlineBulletField(
      "●",
      "ALERGIA A FÁRMACOS",
      formatYesNoField(record.pathologicalHistory.drugAllergies),
    ),
    inlineBulletField(
      "●",
      "TRANSFUSIONES SANGUÍNEAS",
      formatYesNoField(record.pathologicalHistory.bloodTransfusions),
    ),
    inlineBulletField(
      "●",
      "CONTACTO TBC",
      formatYesNoField(record.pathologicalHistory.tbcContact),
    ),
    inlineBulletField(
      "●",
      "CONDUCTA DE RIESGO",
      formatYesNoField(record.pathologicalHistory.riskBehavior),
    ),
  );

  // II. EXAMEN FÍSICO
  const vs = record.vitalSigns;
  const vitalsLine = `PA: ${vs.pa || "___"}   FC: ${vs.fc || "___"}   FR: ${vs.fr || "___"}   T°: ${vs.temp || "___"} ;   SAT O2: ${vs.satO2 || "___"}   FIO2: ${vs.fio2 || "___"}`;
  const reg = record.regionalExam;

  children.push(
    sectionTitle("II. EXAMEN FÍSICO:"),
    subSectionTitle("II.1. SIGNOS VITALES:", false),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [run(vitalsLine, { bold: true })],
    }),
    subSectionTitle("II.2. EXAMEN GENERAL:", false),
    ...multiLineParagraphs(record.generalExam),
    subSectionTitle("II.3. EXAMEN REGIONAL:", false),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [run("a) PIEL, TCSC Y FANERAS:", { bold: true })],
    }),
    inlineBulletField("▪", "PIEL", reg.skin, 480),
    inlineBulletField("▪", "TCSC", reg.tcsc, 480),
    inlineBulletField("▪", "MUCOSAS", reg.mucosa, 480),
    inlineBulletField("▪", "SISTEMA LINFÁTICO", reg.lymphatic, 480),
    inlineBulletField("▪", "OSTEOMUSCULAR", reg.osteomuscular, 480),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [run("b) CABEZA:", { bold: true })],
    }),
    inlineBulletField("▪", "CRÁNEO", reg.cranium, 480),
    inlineBulletField("▪", "OJOS", reg.eyes, 480),
    inlineBulletField("▪", "NARIZ", reg.nose, 480),
    inlineBulletField("▪", "OÍDO", reg.ears, 480),
    inlineBulletField("▪", "BOCA", reg.mouth, 480),
    inlineBulletField("▪", "OROFARINGE", reg.oropharynx, 480),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [run("c) TÓRAX Y PULMONES:", { bold: true })],
    }),
    inlineBulletField("▪", "INSPECCIÓN", reg.thoraxInspection, 480),
    inlineBulletField("▪", "PERCUSIÓN", reg.thoraxPercussion, 480),
    inlineBulletField("▪", "AUSCULTACIÓN", reg.thoraxAuscultation, 480),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [run("d) APARATO CARDIOVASCULAR:", { bold: true })],
    }),
    inlineBulletField("▪", "INSPECCIÓN", reg.cardioInspection, 480),
    inlineBulletField("▪", "AUSCULTACIÓN", reg.cardioAuscultation, 480),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [run("e) ABDOMEN:", { bold: true })],
    }),
    inlineBulletField("▪", "INSPECCIÓN", reg.abdomenInspection, 480),
    inlineBulletField("▪", "AUSCULTACIÓN", reg.abdomenAuscultation, 480),
    inlineBulletField("▪", "PALPACIÓN", reg.abdomenPalpation, 480),
    inlineBulletField("▪", "PERCUSIÓN", reg.abdomenPercussion, 480),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [run("f) EXAMEN NEUROLÓGICO:", { bold: true })],
    }),
    inlineBulletField("▪", "CONCIENCIA", reg.neuroConsciousness, 480),
    inlineBulletField("▪", "SENSIBILIDAD", reg.neuroSensitivity, 480),
    inlineBulletField("▪", "FUERZA MUSCULAR", reg.neuroMotorStrength, 480),
    inlineBulletField("▪", "SIGNOS MENÍNGEOS", reg.neuroMeningeal, 480),
    new Paragraph({
      spacing: { before: 80, after: 40 },
      children: [run("g) APARATO GENITOURINARIO:", { bold: true })],
    }),
    inlineBulletField("▪", "PUÑO PERCUSIÓN LUMBAR", reg.guPpl, 480),
    inlineBulletField("▪", "PUNTOS DOLOROSOS RENOURETERALES", reg.guPrru, 480),
    inlineBulletField("▪", "PUNTOS COSTOVERTEBRALES", reg.guPcv, 480),
  );

  // III. EXÁMENES AUXILIARES
  children.push(sectionTitle("III. EXÁMENES AUXILIARES:"));
  children.push(
    new Paragraph({
      spacing: { before: 60, after: 40 },
      children: [run("LABORATORIOS:", { bold: true })],
    }),
  );

  const validLabs = record.auxiliaryLabs.filter((item) => item.result.trim());
  if (validLabs.length === 0) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [run("Sin resultados registrados.")],
      }),
    );
  } else {
    const grouped = new Map<string, typeof validLabs>();
    for (const item of validLabs) {
      const cat = (item.category || "OTRO").toUpperCase();
      const arr = grouped.get(cat) ?? [];
      arr.push(item);
      grouped.set(cat, arr);
    }
    for (const [category, items] of grouped.entries()) {
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 30 },
          children: [run(`[${category}]`, { bold: true })],
        }),
      );
      for (const entry of items) {
        const dateLabel = entry.date
          ? `(${formatShortDateDM(entry.date)}): `
          : "";
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              run(dateLabel, { bold: true }),
              run(entry.result.trim()),
            ],
          }),
        );
      }
    }
  }

  children.push(
    new Paragraph({
      spacing: { before: 100, after: 40 },
      children: [run("IMÁGENES:", { bold: true })],
    }),
  );

  const validImgs = record.auxiliaryImages.filter(
    (item) => item.findings.trim() || item.imageDataUrl,
  );
  if (validImgs.length === 0) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [run("Sin estudios de imágenes registrados.")],
      }),
    );
  } else {
    for (const img of validImgs) {
      const dateStr = img.date ? `(${formatDateDMY(img.date)}) ` : "";
      const modStr = img.modality ? `${img.modality}: ` : "";
      children.push(
        new Paragraph({
          spacing: { after: 50 },
          children: [
            run(`${dateStr}${modStr}`, { bold: true }),
            run(img.findings.trim()),
          ],
        }),
      );
      if (includeImages && img.imageDataUrl) {
        const bytes = dataUrlToUint8Array(img.imageDataUrl);
        if (bytes) {
          children.push(
            new Paragraph({
              spacing: { after: 80 },
              children: [
                new ImageRun({
                  data: bytes,
                  transformation: { width: 240, height: 160 },
                  type: detectDocxImageType(img.imageDataUrl),
                }),
              ],
            }),
          );
        }
      }
    }
  }

  // IV. DIAGNÓSTICOS
  children.push(sectionTitle("IV. DIAGNÓSTICOS:"), buildDiagnosesTable(record));

  // V. PLAN DE TRABAJO
  children.push(sectionTitle("V. PLAN DE TRABAJO:", false));
  const validPlan = record.workPlan.filter((item) => item.description.trim());
  if (validPlan.length === 0) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [run("—")],
      }),
    );
  } else {
    for (const item of validPlan) {
      const dateSuffix = item.date ? ` (${formatShortDateDM(item.date)})` : "";
      children.push(
        new Paragraph({
          spacing: { after: 45 },
          indent: { left: 360, hanging: 180 },
          children: [
            run("- ", { bold: true }),
            run(`${item.description.trim()}${dateSuffix}`),
          ],
        }),
      );
    }
  }

  // VI. TRATAMIENTO
  children.push(sectionTitle("VI. TRATAMIENTO:"));
  const validTreatments = record.treatments.filter((item) =>
    item.indication.trim(),
  );
  if (validTreatments.length === 0) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [run("—")],
      }),
    );
  } else {
    validTreatments.forEach((item, index) => {
      children.push(
        new Paragraph({
          spacing: { after: 45 },
          indent: { left: 360, hanging: 200 },
          children: [
            run(`${index + 1}. `, { bold: true }),
            run(item.indication.trim()),
          ],
        }),
      );
    });
  }

  // Pie de firmas
  if (record.performedBy.trim() || record.inChargeOf.trim()) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 240, after: 40 },
        children: [
          run("REALIZADO POR: ", { bold: true, underline: true }),
          run(record.performedBy.trim() || "____________________"),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 80 },
        children: [
          run("A CARGO DE: ", { bold: true, underline: true }),
          run(record.inChargeOf.trim() || "____________________"),
        ],
      }),
    );
  }

  return children;
}

function buildAdmissionNoteChildren(record: HcIngresoRecord): Paragraph[] {
  const note = record.admissionNote;
  const paragraphs: Paragraph[] = [];

  paragraphs.push(
    new Paragraph({
      spacing: { after: 60 },
      children: [
        run("NOTA DE INGRESO:", {
          bold: true,
          underline: true,
          size: HEADING_SIZE,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        run(note.headerLine.trim() || "MED INT 5 - 2BE", {
          bold: true,
          size: HEADING_SIZE,
        }),
      ],
    }),
  );

  if (note.physiciansLine.trim()) {
    paragraphs.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [run(note.physiciansLine.trim(), { bold: true })],
      }),
    );
  }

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

  for (const [label, value] of inlineFields) {
    paragraphs.push(
      new Paragraph({
        spacing: { after: 50 },
        children: [run(`${label}: `, { bold: true }), run(value.trim() || "—")],
      }),
    );
  }

  paragraphs.push(
    new Paragraph({
      spacing: { before: 100, after: 40 },
      children: [run("RELATO:", { bold: true })],
    }),
    ...multiLineParagraphs(note.story),
    new Paragraph({
      spacing: { before: 100, after: 40 },
      children: [run("EXAMEN FÍSICO:", { bold: true })],
    }),
    ...multiLineParagraphs(note.physicalExamSummary),
    new Paragraph({
      spacing: { before: 100, after: 40 },
      children: [run("EXÁMENES AUXILIARES:", { bold: true })],
    }),
    ...multiLineParagraphs(note.auxiliaryExamsSummary),
    new Paragraph({
      spacing: { before: 100, after: 40 },
      children: [
        run(note.diagnosesHeader.trim() || "DIAGNÓSTICOS:", { bold: true }),
      ],
    }),
    ...multiLineParagraphs(note.diagnosesSummary),
    new Paragraph({
      spacing: { before: 100, after: 40 },
      children: [run("PLAN:", { bold: true })],
    }),
    ...multiLineParagraphs(note.planSummary),
    new Paragraph({
      spacing: { before: 100, after: 40 },
      children: [run("RP.:", { bold: true })],
    }),
    ...multiLineParagraphs(note.rpSummary),
  );

  return paragraphs;
}

export async function exportHcIngresoToWord(
  patient: Patient,
  record: HcIngresoRecord,
  scope: HcExportScope = "both",
  includeImages = true,
): Promise<void> {
  const children: (Paragraph | Table)[] = [];

  if (scope === "hc" || scope === "both") {
    children.push(...buildHcSheetChildren(patient, record, includeImages));
  }

  if (scope === "both") {
    children.push(
      new Paragraph({
        children: [new PageBreak()],
      }),
    );
  }

  if (scope === "nota" || scope === "both") {
    children.push(...buildAdmissionNoteChildren(record));
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11909,
              height: 16834,
            },
            margin: {
              top: 1134,
              right: 1134,
              bottom: 1134,
              left: 1134,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const fullNameSlug = getPatientFullName(patient)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

  const scopeSuffix =
    scope === "hc"
      ? "HC_Ingreso"
      : scope === "nota"
        ? "Nota_Ingreso"
        : "HC_y_Nota_Ingreso";

  const filename = `${scopeSuffix}_${fullNameSlug || patient.dni || "Paciente"}.docx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
