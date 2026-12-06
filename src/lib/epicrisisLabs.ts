import { formatLabDateShort, formatLabValue } from "@/lib/labAnalytics";
import { getLabParameter, LAB_PANELS_BY_ID } from "@/lib/labCatalog";
import type { LabMeasurement, LabRecord } from "@/types/lab";

export interface LatestPatientLabOption {
  panelId: string;
  panelTitle: string;
  shortTitle: string;
  collectedAt: string;
  formattedDate: string;
  recordId: string;
  summaryLine: string;
  measurementCount: number;
}

function formatMeasurementPair(measurement: LabMeasurement): string | null {
  const def = getLabParameter(measurement.parameterId);
  const rawLabel = def?.shortName ?? measurement.parameterId;
  const label = rawLabel.replace(/\s*%$/, "");

  if (measurement.value === null && !measurement.textValue?.trim()) {
    return null;
  }

  const valueText =
    measurement.value !== null
      ? formatLabValue(measurement.value, def?.decimals ?? 1)
      : (measurement.textValue?.trim() ?? "");

  const unit = (measurement.unit || def?.unit || "").trim();
  if (!unit || unit === "ratio") {
    return `${label}: ${valueText}`;
  }
  if (unit === "%") {
    return `${label}: ${valueText}%`;
  }
  return `${label}: ${valueText} ${unit}`;
}

export function formatLabRecordForEpicrisis(record: LabRecord): string {
  const panelMeta = LAB_PANELS_BY_ID[record.panelId];
  const title = panelMeta?.shortName ?? record.panelTitle;
  const dateLabel = formatLabDateShort(record.collectedAt);

  const pairs = record.results
    .map(formatMeasurementPair)
    .filter((item): item is string => Boolean(item));

  if (pairs.length === 0) {
    return `${title} (${dateLabel}): Sin valores registrados.`;
  }

  return `${title} (${dateLabel}): ${pairs.join(", ")}.`;
}

/**
 * Devuelve una opción por cada tipo de prueba de laboratorio del paciente,
 * tomando únicamente el registro de la última fecha disponible para cada prueba.
 */
export function getLatestPatientLabOptions(
  labRecords: readonly LabRecord[],
  patientId: string,
): LatestPatientLabOption[] {
  const patientRecords = labRecords.filter(
    (record) => record.patientId === patientId,
  );

  const latestByPanel = new Map<string, LabRecord>();

  for (const record of patientRecords) {
    const existing = latestByPanel.get(record.panelId);
    if (!existing) {
      latestByPanel.set(record.panelId, record);
      continue;
    }

    const cmpCollected = record.collectedAt.localeCompare(existing.collectedAt);
    if (
      cmpCollected > 0 ||
      (cmpCollected === 0 &&
        record.createdAt.localeCompare(existing.createdAt) > 0)
    ) {
      latestByPanel.set(record.panelId, record);
    }
  }

  const panelOrder = new Map<string, number>([
    ["hemograma", 0],
    ["hb_control", 1],
    ["biochemistry", 2],
    ["hepatic_coag", 3],
  ]);

  return Array.from(latestByPanel.values())
    .sort((a, b) => {
      const orderA = panelOrder.get(a.panelId) ?? 99;
      const orderB = panelOrder.get(b.panelId) ?? 99;
      if (orderA !== orderB) return orderA - orderB;
      return b.collectedAt.localeCompare(a.collectedAt);
    })
    .map((record) => {
      const panelMeta = LAB_PANELS_BY_ID[record.panelId];
      const formattedDate = formatLabDateShort(record.collectedAt);
      const validMeasurements = record.results.filter(
        (item) => item.value !== null || Boolean(item.textValue?.trim()),
      );

      return {
        panelId: record.panelId,
        panelTitle: record.panelTitle || panelMeta?.name || record.panelId,
        shortTitle: panelMeta?.shortName ?? record.panelTitle,
        collectedAt: record.collectedAt,
        formattedDate,
        recordId: record.id,
        summaryLine: formatLabRecordForEpicrisis(record),
        measurementCount: validMeasurements.length,
      };
    });
}

export function appendLabLineToAuxiliaryExams(
  currentText: string,
  summaryLine: string,
): string {
  const cleanLine = summaryLine.trim();
  if (!cleanLine) return currentText;

  const trimmedCurrent = currentText.trim();
  if (!trimmedCurrent) return cleanLine;

  if (trimmedCurrent.includes(cleanLine)) {
    return currentText;
  }

  return `${trimmedCurrent}\n${cleanLine}`;
}
