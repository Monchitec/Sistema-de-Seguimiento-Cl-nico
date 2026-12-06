export type LabCategory =
  "hematology" | "biochemistry" | "hepatic" | "coagulation" | "other";

export type LabFlag =
  "normal" | "low" | "high" | "critical_low" | "critical_high";

export type LabRecordSource = "manual" | "imported";

export interface LabParameterDefinition {
  id: string;
  name: string;
  shortName: string;
  category: LabCategory;
  unit: string;
  decimals: number;
  refMin: number;
  refMax: number;
  criticalMin?: number;
  criticalMax?: number;
  aliases: readonly string[];
  featured?: boolean;
}

export interface LabPanelTemplate {
  id: string;
  name: string;
  shortName: string;
  category: LabCategory;
  description: string;
  parameterIds: readonly string[];
}

export interface LabMeasurement {
  parameterId: string;
  value: number | null;
  textValue?: string;
  unit: string;
  flag: LabFlag;
}

export interface LabRecord {
  id: string;
  patientId: string;
  panelId: string;
  panelTitle: string;
  collectedAt: string;
  source: LabRecordSource;
  notes?: string;
  attachmentId?: string;
  results: LabMeasurement[];
  createdAt: string;
}

export interface NewLabRecordPayload {
  patientId: string;
  panelId: string;
  panelTitle: string;
  collectedAt: string;
  source?: LabRecordSource;
  notes?: string;
  attachmentId?: string;
  results: LabMeasurement[];
}

export interface LabImportDraftEntry {
  parameterId: string;
  rawLabel: string;
  value: number | null;
  confidence: "high" | "medium" | "low";
}

export interface LabImportDraft {
  panelId: string;
  collectedAt?: string;
  sourceFileName: string;
  entries: LabImportDraftEntry[];
}
