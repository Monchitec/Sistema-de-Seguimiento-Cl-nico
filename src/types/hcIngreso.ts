import { formatDateDMY, formatShortDateDM, getTodayIsoDate } from "@/lib/dates";
import { calculateAgeYears } from "@/lib/patient";
import type { MaritalStatus, Patient, PatientRace } from "@/types/patient";

export type HcSexOption = "MASCULINO" | "FEMENINO" | "";
export type HcRaceOption =
  "MESTIZO" | "CAUCÁSICO" | "NEGRO" | "INDIO" | "ASIÁTICO" | "";
export type HcLanguageOption =
  "CASTELLANO" | "QUECHUA" | "INGLÉS" | "OTRO" | "";
export type HcReligionOption =
  "CATÓLICO" | "EVANGÉLICO" | "CRISTIANO" | "TESTIGO DE JEHOVÁ" | "OTRO" | "";
export type HcMaritalStatusOption =
  | "CASADO"
  | "SOLTERO"
  | "CONVIVIENTE"
  | "VIUDO"
  | "SEPARADO"
  | "DIVORCIADO"
  | "";
export type HcAdmissionModeOption =
  "EMERGENCIA" | "CONSULTA EXTERNA" | "TRANSFERENCIA DE SERVICIO" | "";
export type HcAnamnesisTypeOption = "DIRECTA" | "INDIRECTA" | "MIXTA" | "";
export type HcOnsetModeOption = "INSIDIOSO" | "PROGRESIVO" | "SÚBITO" | "";
export type HcCourseOption =
  "PROGRESIVO" | "INSIDIOSO" | "SÚBITO" | "ESTACIONARIO" | "INTERMITENTE" | "";
export type HcBioFunctionStatus = "CONSERVADO" | "ALTERADO" | "";
export type HcYesNoStatus = "NO" | "SI" | "";
export type HcBasalStateOption = "INDEPENDIENTE" | "DEPENDIENTE" | "";

export interface HcBioFunctionField {
  status: HcBioFunctionStatus;
  description: string;
}

export interface HcYesNoField {
  status: HcYesNoStatus;
  description: string;
}

export interface HcVitalSigns {
  pa: string;
  fc: string;
  fr: string;
  temp: string;
  satO2: string;
  fio2: string;
}

export interface HcRegionalExam {
  // a) Piel, TCSC y faneras
  skin: string;
  tcsc: string;
  mucosa: string;
  lymphatic: string;
  osteomuscular: string;
  // b) Cabeza
  cranium: string;
  eyes: string;
  nose: string;
  ears: string;
  mouth: string;
  oropharynx: string;
  // c) Tórax y pulmones
  thoraxInspection: string;
  thoraxPercussion: string;
  thoraxAuscultation: string;
  // d) Aparato cardiovascular
  cardioInspection: string;
  cardioAuscultation: string;
  // e) Abdomen
  abdomenInspection: string;
  abdomenAuscultation: string;
  abdomenPalpation: string;
  abdomenPercussion: string;
  // f) Examen neurológico
  neuroConsciousness: string;
  neuroSensitivity: string;
  neuroMotorStrength: string;
  neuroMeningeal: string;
  // g) Aparato genitourinario
  guPpl: string;
  guPrru: string;
  guPcv: string;
}

export interface HcAuxiliaryLabEntry {
  id: string;
  date: string;
  category: string;
  result: string;
}

export interface HcAuxiliaryImageEntry {
  id: string;
  date: string;
  modality: string;
  findings: string;
  imageDataUrl?: string;
  imageName?: string;
}

export interface HcDiagnosisRow {
  id: string;
  diagnosis: string;
  cie10: string;
}

export interface HcWorkPlanItem {
  id: string;
  description: string;
  date: string;
  syncedToPending?: boolean;
}

export interface HcTreatmentItem {
  id: string;
  indication: string;
}

export interface HcAdmissionNoteData {
  headerLine: string;
  physiciansLine: string;
  medicalHistory: string;
  surgicalHistory: string;
  habitualMedication: string;
  rams: string;
  fie: string;
  fi2be: string;
  te: string;
  course: string;
  story: string;
  physicalExamSummary: string;
  auxiliaryExamsSummary: string;
  diagnosesHeader: string;
  diagnosesSummary: string;
  planSummary: string;
  rpSummary: string;
}

export interface HcIngresoRecord {
  patientId: string;
  updatedAt: string;

  // Encabezado y tabla de identificación
  hospitalName: string;
  serviceName: string;
  creationDate: string;
  creationTime: string;
  paternalLastName: string;
  maternalLastName: string;
  firstName: string;
  hclNumber: string;
  dniNumber: string;
  section: string;
  bedLabel: string;

  // I. Anamnesis — Datos de filiación
  birthDate?: string;
  age: string;
  sex: HcSexOption;
  race: HcRaceOption;
  language: HcLanguageOption;
  languageOther: string;
  birthPlace: string;
  originPlace: string;
  religion: HcReligionOption;
  religionOther: string;
  maritalStatus: HcMaritalStatusOption;
  educationLevel: string;
  occupation: string;
  address: string;
  emgAdmissionDate: string;
  wardAdmissionDate: string;
  admissionMode: HcAdmissionModeOption;
  admissionModeDetail: string;
  responsiblePerson: string;
  contactPhone: string;

  // Enfermedad actual
  anamnesisType: HcAnamnesisTypeOption;
  illnessDuration: string;
  onsetMode: HcOnsetModeOption;
  course: HcCourseOption;
  mainSymptoms: string;
  chronologicalStory: string;
  anamnesisExpansion: string;

  // 1.1 Funciones biológicas
  biologicalFunctions: {
    appetite: HcBioFunctionField;
    thirst: HcBioFunctionField;
    urine: HcBioFunctionField;
    stool: HcBioFunctionField;
    sleep: HcBioFunctionField;
    weight: HcBioFunctionField;
  };

  // Antecedentes generales
  generalHistory: {
    housing: string;
    diet: string;
    alcohol: HcYesNoField;
    tobacco: HcYesNoField;
    illegalDrugs: HcYesNoField;
    recentTravel: HcYesNoField;
    recentImmunizations: HcYesNoField;
  };

  // Antecedentes patológicos
  pathologicalHistory: {
    basalState: HcBasalStateOption;
    congenitalDiseases: HcYesNoField;
    childhoodDiseases: HcYesNoField;
    adultDiseases: string;
    surgeries: string;
    habitualMedication: string;
    familyHistory: HcYesNoField;
    drugAllergies: HcYesNoField;
    bloodTransfusions: HcYesNoField;
    tbcContact: HcYesNoField;
    riskBehavior: HcYesNoField;
  };

  // II. Examen físico
  vitalSigns: HcVitalSigns;
  generalExam: string;
  regionalExam: HcRegionalExam;

  // III. Exámenes auxiliares (base para Nota de Ingreso y Epicrisis)
  auxiliaryLabs: HcAuxiliaryLabEntry[];
  auxiliaryImages: HcAuxiliaryImageEntry[];

  // IV. Diagnósticos + CIE-10 (base para Nota de Ingreso y Epicrisis)
  diagnoses: HcDiagnosisRow[];

  // V. Plan de trabajo (integrable con Lista de Pendientes)
  workPlan: HcWorkPlanItem[];

  // VI. Tratamiento (base para Nota de Ingreso y Epicrisis)
  treatments: HcTreatmentItem[];
  showPerformedBy?: boolean;
  performedBy: string;
  showInChargeOf?: boolean;
  inChargeOf: string;

  // Hoja 2: Nota de Ingreso
  admissionNote: HcAdmissionNoteData;
}

export const DEFAULT_HOUSING_TEXT =
  "MATERIAL NOBLE, CUENTA CON SERVICIOS BÁSICOS.";

export const DEFAULT_GENERAL_EXAM_TEXT =
  "AREG, AREN, AREH, HEMODINÁMICAMENTE ESTABLE, VENTILANDO ESPONTÁNEAMENTE SIN SOPORTE O2. COLABORA CON EL EXAMEN.";

export const DEFAULT_REGIONAL_EXAM: HcRegionalExam = {
  skin: "T/H/E, LLENADO CAPILAR <2 SEG. NO PALIDEZ, NO ICTERICIA, NO PÚRPURA, NO PETEQUIAS.",
  tcsc: "TEJIDO ADIPOSO CONSERVADO, NO EDEMAS.",
  mucosa: "MUCOSAS HIDRATADAS.",
  lymphatic: "NO SE PALPAN NÓDULOS.",
  osteomuscular:
    "MOVILIZA EXTREMIDADES CON RANGO ARTICULAR CONSERVADO AL MOVIMIENTO ACTIVO Y PASIVO.",
  cranium: "NORMOCÉFALO, NO SE PALPAN MASAS, IMPLANTACIÓN CAPILAR ADECUADA.",
  eyes: "ADECUADA APERTURA OCULAR.",
  nose: "TABIQUE NASAL SIN DESVIACIONES, RECTA, NO SECRECIONES.",
  ears: "PABELLONES AURICULARES NORMALES, CONDUCTO AUDITIVO EXTERNO PERMEABLE, NO SECRECIONES, NO SIGNOS DE FLOGOSIS.",
  mouth: "MUCOSAS ORALES HÚMEDAS, SIN ALTERACIONES.",
  oropharynx: "NO CONGESTIVA, SIN ALTERACIONES.",
  thoraxInspection: "PATRÓN RESPIRATORIO RÍTMICO, AMPLEXACIÓN CONSERVADA.",
  thoraxPercussion: "SONORIDAD CONSERVADA.",
  thoraxAuscultation: "MV CONSERVADO PASA BIEN EN ACP, NO RUIDOS AGREGADOS.",
  cardioInspection: "SIN ALTERACIONES ANATÓMICAS.",
  cardioAuscultation: "RCR DE INTENSIDAD NORMAL, NO SOPLOS.",
  abdomenInspection: "GLOBULOSO, PANÍCULO ADIPOSO CONSERVADO.",
  abdomenAuscultation: "RUIDOS HIDROAÉREOS PRESENTES Y CONSERVADOS.",
  abdomenPalpation:
    "BLANDO, DEPRESIBLE, NO SE PALPAN MASAS, NO DOLOR A LA PALPACIÓN PROFUNDA NI SUPERFICIAL.",
  abdomenPercussion: "MATIDEZ Y TIMPANISMO CONSERVADO.",
  neuroConsciousness: "LOTEP, GLASGOW 15/15. PUPILAS ISOCÓRICAS REACTIVAS.",
  neuroSensitivity: "SENSIBILIDAD PROPIOCEPTIVA CONSERVADA.",
  neuroMotorStrength: "CONSERVADA EN MMSS Y MMII. NO DÉFICIT MOTOR.",
  neuroMeningeal: "AUSENTES.",
  guPpl: "NEGATIVO",
  guPrru: "NEGATIVO",
  guPcv: "NEGATIVO",
};

export const HC_LAB_CATEGORY_OPTIONS = [
  "HEMOGRAMA",
  "RFA",
  "BIOQUÍMICO",
  "PERFIL COAGULACIÓN",
  "PERFIL HEPÁTICO",
  "PERFIL RENAL",
  "ELECTROLITOS",
  "ANÁLISIS DE ORINA",
  "UROCULTIVO",
  "HEMOCULTIVO",
  "AGA Y ELECTROLITOS",
  "OTRO",
] as const;

export const HC_IMAGE_MODALITY_OPTIONS = [
  "ECOGRAFÍA",
  "TAC / TEM",
  "RADIOGRAFÍA (RX)",
  "RESONANCIA (RMN)",
  "ECOCARDIOGRAMA (ETT)",
  "ECO DOPPLER",
  "ENDOSCOPÍA",
  "EKG",
  "OTRO",
] as const;

export const HC_EDUCATION_SUGGESTIONS = [
  "SIN INSTRUCCIÓN",
  "PRIMARIA INCOMPLETA",
  "PRIMARIA COMPLETA",
  "SECUNDARIA INCOMPLETA",
  "SECUNDARIA COMPLETA",
  "SUPERIOR TÉCNICO",
  "SUPERIOR UNIVERSITARIO",
] as const;

function mapPatientRaceToHc(race?: PatientRace): HcRaceOption {
  switch (race) {
    case "mestizo":
      return "MESTIZO";
    case "blanco":
      return "CAUCÁSICO";
    case "negro":
      return "NEGRO";
    case "indigena":
      return "INDIO";
    case "asiatico":
      return "ASIÁTICO";
    default:
      return "";
  }
}

function mapPatientMaritalToHc(status?: MaritalStatus): HcMaritalStatusOption {
  switch (status) {
    case "casado":
      return "CASADO";
    case "soltero":
      return "SOLTERO";
    case "viudo":
      return "VIUDO";
    case "divorciado":
      return "DIVORCIADO";
    default:
      return "";
  }
}

function getCurrentTimeHM(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function formatYesNoField(field: HcYesNoField): string {
  if (!field.status && !field.description.trim()) return "";
  if (field.status === "NO") {
    return field.description.trim() ? `NO (${field.description.trim()})` : "NO";
  }
  if (field.status === "SI") {
    return field.description.trim() ? `SÍ: ${field.description.trim()}` : "SÍ";
  }
  return field.description.trim();
}

export function formatBioFunctionField(field: HcBioFunctionField): string {
  if (!field.status && !field.description.trim()) return "";
  if (field.status && field.description.trim()) {
    return `${field.status}: ${field.description.trim()}`;
  }
  return field.status || field.description.trim();
}

export function buildAdmissionNoteFromHc(
  record: HcIngresoRecord,
): HcAdmissionNoteData {
  const physicians = [record.performedBy.trim(), record.inChargeOf.trim()]
    .filter(Boolean)
    .join(" / ");

  const ramsText =
    record.pathologicalHistory.drugAllergies.status === "NO"
      ? "NIEGA"
      : formatYesNoField(record.pathologicalHistory.drugAllergies) || "NIEGA";

  const storyParts = [
    record.chronologicalStory.trim(),
    record.anamnesisExpansion.trim(),
  ].filter(Boolean);

  const examLines: string[] = [];
  if (record.generalExam.trim()) {
    examLines.push(record.generalExam.trim());
  }
  if (record.regionalExam.neuroConsciousness.trim()) {
    examLines.push(`SNC: ${record.regionalExam.neuroConsciousness.trim()}`);
  }
  if (record.regionalExam.thoraxAuscultation.trim()) {
    examLines.push(`TYP: ${record.regionalExam.thoraxAuscultation.trim()}`);
  }
  const abdParts = [
    record.regionalExam.abdomenInspection.trim(),
    record.regionalExam.abdomenPalpation.trim(),
    record.regionalExam.abdomenAuscultation.trim(),
  ].filter(Boolean);
  if (abdParts.length > 0) {
    examLines.push(`ABD: ${abdParts.join(" ")}`);
  }
  if (record.regionalExam.guPpl.trim()) {
    examLines.push(`SGU: PPL (${record.regionalExam.guPpl.trim()}).`);
  }
  const pymParts = [
    record.regionalExam.skin.trim(),
    record.regionalExam.tcsc.trim(),
  ].filter(Boolean);
  if (pymParts.length > 0) {
    examLines.push(`PYM: ${pymParts.join(" ")}`);
  }
  examLines.push("DIU: ...... CC C/24H   DEP: .... CC C/24H,   HGT: ....");

  const auxLines: string[] = [];
  if (record.auxiliaryLabs.length > 0) {
    const grouped = new Map<string, HcAuxiliaryLabEntry[]>();
    for (const item of record.auxiliaryLabs) {
      if (!item.result.trim()) continue;
      const key = (item.category.trim() || "LABORATORIO").toUpperCase();
      const list = grouped.get(key) ?? [];
      list.push(item);
      grouped.set(key, list);
    }
    for (const [category, items] of grouped.entries()) {
      auxLines.push(category);
      for (const entry of items) {
        const datePrefix = entry.date.trim()
          ? `${formatShortDateDM(entry.date.trim())} `
          : "";
        auxLines.push(`${datePrefix}${entry.result.trim()}`);
      }
    }
  }
  if (record.auxiliaryImages.length > 0) {
    const validImgs = record.auxiliaryImages.filter((i) => i.findings.trim());
    if (validImgs.length > 0) {
      auxLines.push("IMÁGENES");
      for (const img of validImgs) {
        const datePart = img.date.trim()
          ? `(${formatDateDMY(img.date.trim())}) `
          : "";
        const modPart = img.modality.trim() ? `${img.modality.trim()}: ` : "";
        auxLines.push(`${datePart}${modPart}${img.findings.trim()}`);
      }
    }
  }

  const sexWord =
    record.sex === "FEMENINO"
      ? "MUJER"
      : record.sex === "MASCULINO"
        ? "VARÓN"
        : "PACIENTE";
  const ageClean = record.age.trim();
  const diagnosesHeader =
    sexWord === "PACIENTE"
      ? `PACIENTE${ageClean ? ` DE ${ageClean.toUpperCase()}` : ""} CON LOS DX:`
      : `PACIENTE ${sexWord}${ageClean ? ` DE ${ageClean.toUpperCase()}` : ""} CON LOS DX:`;

  const diagnosesSummary = record.diagnoses
    .filter((row) => row.diagnosis.trim())
    .map((row, index) => {
      const code = row.cie10.trim()
        ? ` (${row.cie10.trim().toUpperCase()})`
        : "";
      return `${index + 1}. ${row.diagnosis.trim()}${code}`;
    })
    .join("\n");

  const planSummary = record.workPlan
    .filter((item) => item.description.trim())
    .map((item) => {
      const dateSuffix = item.date.trim()
        ? ` (${formatShortDateDM(item.date.trim())})`
        : "";
      return `${item.description.trim()}${dateSuffix}`;
    })
    .join("\n");

  const rpSummary = record.treatments
    .filter((item) => item.indication.trim())
    .map((item) => item.indication.trim())
    .join("\n");

  const bedUpper = record.bedLabel.trim().toUpperCase();
  const sectionUpper = record.section.trim().toUpperCase() || "2BE";
  const isIntermediateBed =
    /(671|673|675|677|663|665|667|669|-I\b)/i.test(bedUpper);
  const careLevel = isIntermediateBed ? "INTERMEDIO" : "GENERALES";

  return {
    headerLine: `MED INT 5 - ${sectionUpper} - ${careLevel}${bedUpper ? ` ${bedUpper}` : ""}`,
    physiciansLine: physicians || record.admissionNote.physiciansLine,
    medicalHistory: record.pathologicalHistory.adultDiseases.trim(),
    surgicalHistory: record.pathologicalHistory.surgeries.trim(),
    habitualMedication: record.pathologicalHistory.habitualMedication.trim(),
    rams: ramsText,
    fie: record.emgAdmissionDate
      ? formatShortDateDM(record.emgAdmissionDate)
      : "",
    fi2be: record.wardAdmissionDate
      ? formatShortDateDM(record.wardAdmissionDate)
      : "",
    te: record.illnessDuration.trim(),
    course: record.course,
    story: storyParts.join("\n\n"),
    physicalExamSummary: examLines.join("\n"),
    auxiliaryExamsSummary: auxLines.join("\n"),
    diagnosesHeader,
    diagnosesSummary,
    planSummary,
    rpSummary,
  };
}

export function createDefaultHcIngresoRecord(
  patient: Patient,
): HcIngresoRecord {
  const ageYears = calculateAgeYears(patient.birthDate);
  const ageText = ageYears !== null ? `${ageYears} años` : "";
  const sectionDefault = "";
  const bedUpper = patient.bedNumber.trim().toUpperCase();

  return {
    patientId: patient.id,
    updatedAt: "",
    hospitalName: "HOSPITAL NACIONAL GUILLERMO ALMENARA IRIGOYEN",
    serviceName: "SERVICIO DE MEDICINA INTERNA N° 5",
    creationDate: getTodayIsoDate(),
    creationTime: getCurrentTimeHM(),
    paternalLastName: patient.paternalLastName ?? "",
    maternalLastName: patient.maternalLastName ?? "",
    firstName: patient.firstName ?? "",
    hclNumber: patient.dni ?? "",
    dniNumber: "",
    section: sectionDefault,
    bedLabel: patient.bedNumber ?? "",

    birthDate: patient.birthDate ?? "",
    age: ageText,
    sex:
      patient.sex === "M" ? "MASCULINO" : patient.sex === "F" ? "FEMENINO" : "",
    race: mapPatientRaceToHc(patient.race),
    language: "CASTELLANO",
    languageOther: "",
    birthPlace: "",
    originPlace: "",
    religion: "",
    religionOther: "",
    maritalStatus: mapPatientMaritalToHc(patient.maritalStatus),
    educationLevel: "",
    occupation: patient.occupation ?? "",
    address: patient.address ?? "",
    emgAdmissionDate: "",
    wardAdmissionDate: patient.admissionDate ?? getTodayIsoDate(),
    admissionMode: "",
    admissionModeDetail: "",
    responsiblePerson: "",
    contactPhone: patient.phone ?? "",

    anamnesisType: "",
    illnessDuration: "",
    onsetMode: "",
    course: "",
    mainSymptoms: "",
    chronologicalStory: "",
    anamnesisExpansion: "",

    biologicalFunctions: {
      appetite: { status: "", description: "" },
      thirst: { status: "", description: "" },
      urine: { status: "", description: "" },
      stool: { status: "", description: "" },
      sleep: { status: "", description: "" },
      weight: { status: "", description: "" },
    },

    generalHistory: {
      housing: DEFAULT_HOUSING_TEXT,
      diet: "",
      alcohol: { status: "", description: "" },
      tobacco: { status: "", description: "" },
      illegalDrugs: { status: "", description: "" },
      recentTravel: { status: "", description: "" },
      recentImmunizations: { status: "", description: "" },
    },

    pathologicalHistory: {
      basalState: "",
      congenitalDiseases: { status: "", description: "" },
      childhoodDiseases: { status: "", description: "" },
      adultDiseases: "",
      surgeries: "",
      habitualMedication: "",
      familyHistory: { status: "", description: "" },
      drugAllergies: { status: "", description: "" },
      bloodTransfusions: { status: "", description: "" },
      tbcContact: { status: "", description: "" },
      riskBehavior: { status: "", description: "" },
    },

    vitalSigns: {
      pa: "",
      fc: "",
      fr: "",
      temp: "",
      satO2: "",
      fio2: "",
    },
    generalExam: DEFAULT_GENERAL_EXAM_TEXT,
    regionalExam: { ...DEFAULT_REGIONAL_EXAM },

    auxiliaryLabs: [],
    auxiliaryImages: [],
    diagnoses: [{ id: "hc-diag-1", diagnosis: "", cie10: "" }],
    workPlan: [],
    treatments: [{ id: "hc-tr-1", indication: "" }],
    performedBy: "",
    inChargeOf: "",

    admissionNote: {
      headerLine: `MED INT 5 - ${sectionDefault.toUpperCase()}${bedUpper ? ` - ${bedUpper}` : ""}`,
      physiciansLine: "",
      medicalHistory: "",
      surgicalHistory: "",
      habitualMedication: "",
      rams: "",
      fie: "",
      fi2be: patient.admissionDate
        ? formatShortDateDM(patient.admissionDate)
        : "",
      te: "",
      course: "",
      story: "",
      physicalExamSummary: "",
      auxiliaryExamsSummary: "",
      diagnosesHeader:
        patient.sex === "F"
          ? `PACIENTE MUJER${ageText ? ` DE ${ageText.toUpperCase()}` : ""} CON LOS DX:`
          : patient.sex === "M"
            ? `PACIENTE VARÓN${ageText ? ` DE ${ageText.toUpperCase()}` : ""} CON LOS DX:`
            : `PACIENTE${ageText ? ` DE ${ageText.toUpperCase()}` : ""} CON LOS DX:`,
      diagnosesSummary: "",
      planSummary: "",
      rpSummary: "",
    },
  };
}

export function createBlankHcIngresoRecord(): HcIngresoRecord {
  const today = getTodayIsoDate();
  return {
    patientId: "",
    updatedAt: "",
    hospitalName: "HOSPITAL NACIONAL GUILLERMO ALMENARA IRIGOYEN",
    serviceName: "SERVICIO DE MEDICINA INTERNA N° 5",
    creationDate: today,
    creationTime: getCurrentTimeHM(),
    paternalLastName: "",
    maternalLastName: "",
    firstName: "",
    hclNumber: "",
    dniNumber: "",
    section: "",
    bedLabel: "",

    age: "",
    sex: "",
    race: "",
    language: "CASTELLANO",
    languageOther: "",
    birthPlace: "",
    originPlace: "",
    religion: "",
    religionOther: "",
    maritalStatus: "",
    educationLevel: "",
    occupation: "",
    address: "",
    emgAdmissionDate: "",
    wardAdmissionDate: today,
    admissionMode: "",
    admissionModeDetail: "",
    responsiblePerson: "",
    contactPhone: "",

    anamnesisType: "",
    illnessDuration: "",
    onsetMode: "",
    course: "",
    mainSymptoms: "",
    chronologicalStory: "",
    anamnesisExpansion: "",

    biologicalFunctions: {
      appetite: { status: "", description: "" },
      thirst: { status: "", description: "" },
      urine: { status: "", description: "" },
      stool: { status: "", description: "" },
      sleep: { status: "", description: "" },
      weight: { status: "", description: "" },
    },

    generalHistory: {
      housing: DEFAULT_HOUSING_TEXT,
      diet: "",
      alcohol: { status: "", description: "" },
      tobacco: { status: "", description: "" },
      illegalDrugs: { status: "", description: "" },
      recentTravel: { status: "", description: "" },
      recentImmunizations: { status: "", description: "" },
    },

    pathologicalHistory: {
      basalState: "",
      congenitalDiseases: { status: "", description: "" },
      childhoodDiseases: { status: "", description: "" },
      adultDiseases: "",
      surgeries: "",
      habitualMedication: "",
      familyHistory: { status: "", description: "" },
      drugAllergies: { status: "", description: "" },
      bloodTransfusions: { status: "", description: "" },
      tbcContact: { status: "", description: "" },
      riskBehavior: { status: "", description: "" },
    },

    vitalSigns: {
      pa: "",
      fc: "",
      fr: "",
      temp: "",
      satO2: "",
      fio2: "",
    },
    generalExam: DEFAULT_GENERAL_EXAM_TEXT,
    regionalExam: { ...DEFAULT_REGIONAL_EXAM },

    auxiliaryLabs: [],
    auxiliaryImages: [],
    diagnoses: [{ id: "hc-diag-1", diagnosis: "", cie10: "" }],
    workPlan: [],
    treatments: [{ id: "hc-tr-1", indication: "" }],
    performedBy: "",
    inChargeOf: "",

    admissionNote: {
      headerLine: "MED INT 5 - 2BE",
      physiciansLine: "",
      medicalHistory: "",
      surgicalHistory: "",
      habitualMedication: "",
      rams: "",
      fie: "",
      fi2be: formatShortDateDM(today),
      te: "",
      course: "",
      story: "",
      physicalExamSummary: "",
      auxiliaryExamsSummary: "",
      diagnosesHeader: "PACIENTE CON LOS DX:",
      diagnosesSummary: "",
      planSummary: "",
      rpSummary: "",
    },
  };
}

export function buildVirtualPatientFromHc(
  record: HcIngresoRecord,
  existingPatient?: Patient | null,
): Patient {
  return {
    id: existingPatient?.id ?? (record.patientId || "new-hc"),
    dni: record.hclNumber.trim() || existingPatient?.dni || "",
    firstName: record.firstName.trim() || existingPatient?.firstName || "",
    paternalLastName:
      record.paternalLastName.trim() || existingPatient?.paternalLastName || "",
    maternalLastName:
      record.maternalLastName.trim() || existingPatient?.maternalLastName || "",
    bedNumber: record.bedLabel.trim() || existingPatient?.bedNumber || "",
    phone: record.contactPhone.trim() || existingPatient?.phone,
    side: existingPatient?.side,
    status: existingPatient?.status,
    admissionDate: record.wardAdmissionDate || existingPatient?.admissionDate,
    birthDate: existingPatient?.birthDate,
    occupation: record.occupation.trim() || existingPatient?.occupation,
    address: record.address.trim() || existingPatient?.address,
    sex:
      record.sex === "MASCULINO"
        ? "M"
        : record.sex === "FEMENINO"
          ? "F"
          : existingPatient?.sex,
  };
}

export function hasDiabeticFootDiagnosis(record?: HcIngresoRecord): boolean {
  if (!record?.diagnoses?.length) return false;
  return record.diagnoses.some((item) => {
    const normalized = item.diagnosis
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return normalized.includes("pie diabetico");
  });
}
