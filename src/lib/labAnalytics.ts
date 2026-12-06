import { LAB_PARAMETERS, getLabParameter } from "@/lib/labCatalog";
import type {
  LabCategory,
  LabFlag,
  LabMeasurement,
  LabParameterDefinition,
  LabRecord,
} from "@/types/lab";

export type TrendRangeDays = "all" | 2 | 7 | 30;

export interface LabTrendPoint {
  recordId: string;
  collectedAt: string;
  timestampMs: number;
  value: number;
  flag: LabFlag;
  panelTitle: string;
  notes?: string;
  deltaFromPrev: number | null;
}

export interface LabKpiSummary {
  parameter: LabParameterDefinition;
  latestValue: number;
  previousValue: number | null;
  delta: number | null;
  flag: LabFlag;
  collectedAt: string;
  recordCount: number;
  sparkline: number[];
}

export interface LabMatrixRow {
  parameter: LabParameterDefinition;
  cells: Record<string, LabMeasurement | undefined>;
  latestFlag: LabFlag;
  latestValue: number | null;
  delta: number | null;
}

export function evaluateLabFlag(
  parameterId: string,
  value: number | null,
): LabFlag {
  if (value === null || Number.isNaN(value)) return "normal";
  const def = getLabParameter(parameterId);
  if (!def) return "normal";

  if (def.criticalMin !== undefined && value <= def.criticalMin) {
    return "critical_low";
  }
  if (def.criticalMax !== undefined && value >= def.criticalMax) {
    return "critical_high";
  }
  if (value < def.refMin) return "low";
  if (value > def.refMax) return "high";
  return "normal";
}

export function isAbnormalFlag(flag: LabFlag): boolean {
  return flag !== "normal";
}

export function isCriticalFlag(flag: LabFlag): boolean {
  return flag === "critical_low" || flag === "critical_high";
}

export function getLabFlagLabel(flag: LabFlag): string {
  switch (flag) {
    case "critical_low":
      return "Crítico bajo";
    case "critical_high":
      return "Crítico alto";
    case "low":
      return "Bajo";
    case "high":
      return "Alto";
    case "normal":
      return "Normal";
  }
}

export function formatLabValue(value: number | null, decimals = 1): string {
  if (value === null || Number.isNaN(value)) return "—";
  return value.toFixed(decimals);
}

export function formatLabDelta(delta: number | null, decimals = 1): string {
  if (delta === null || Number.isNaN(delta)) return "Primer control";
  const rounded = Number(delta.toFixed(decimals));
  if (rounded === 0) return "Sin cambio";
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(decimals)}`;
}

export function formatReferenceRange(param: LabParameterDefinition): string {
  const minStr = param.refMin.toFixed(param.decimals);
  const maxStr = param.refMax.toFixed(param.decimals);
  return `${minStr} – ${maxStr} ${param.unit}`;
}

export function formatLabDateTimeShort(isoDateTime: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(isoDateTime);
  if (!match) return isoDateTime;
  return `${match[3]}/${match[2]} · ${match[4]}:${match[5]}`;
}

export function formatLabDateShort(isoDateTime: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDateTime);
  if (!match) return isoDateTime;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatLabTimeShort(isoDateTime: string): string {
  const match = /T(\d{2}):(\d{2})/.exec(isoDateTime);
  if (!match) return "";
  return `${match[1]}:${match[2]}`;
}

export function formatLabDateTimeFull(isoDateTime: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(isoDateTime);
  if (!match) return isoDateTime;
  return `${match[3]}/${match[2]}/${match[1]} ${match[4]}:${match[5]}`;
}

export function getCurrentLocalDateTimeInput(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function parseIsoTimestamp(isoDateTime: string): number {
  const parsed = Date.parse(isoDateTime);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function getPatientLabRecords(
  records: readonly LabRecord[],
  patientId: string,
): LabRecord[] {
  return records
    .filter((record) => record.patientId === patientId)
    .sort(
      (a, b) =>
        parseIsoTimestamp(b.collectedAt) - parseIsoTimestamp(a.collectedAt),
    );
}

export function getParameterTrendSeries(
  patientRecords: readonly LabRecord[],
  parameterId: string,
  rangeDays: TrendRangeDays = "all",
): LabTrendPoint[] {
  const chronological = [...patientRecords].sort(
    (a, b) =>
      parseIsoTimestamp(a.collectedAt) - parseIsoTimestamp(b.collectedAt),
  );

  const allPoints: LabTrendPoint[] = [];
  let prevValue: number | null = null;

  for (const record of chronological) {
    const measurement = record.results.find(
      (item) => item.parameterId === parameterId && item.value !== null,
    );
    if (!measurement || measurement.value === null) continue;

    const deltaFromPrev =
      prevValue !== null ? measurement.value - prevValue : null;
    allPoints.push({
      recordId: record.id,
      collectedAt: record.collectedAt,
      timestampMs: parseIsoTimestamp(record.collectedAt),
      value: measurement.value,
      flag: measurement.flag,
      panelTitle: record.panelTitle,
      notes: record.notes,
      deltaFromPrev,
    });
    prevValue = measurement.value;
  }

  if (rangeDays === "all" || allPoints.length === 0) {
    return allPoints;
  }

  const latestMs = allPoints[allPoints.length - 1].timestampMs;
  const cutoffMs = latestMs - rangeDays * 24 * 60 * 60 * 1000;
  return allPoints.filter((point) => point.timestampMs >= cutoffMs);
}

export function getPatientAvailableParameters(
  patientRecords: readonly LabRecord[],
): LabParameterDefinition[] {
  const presentIds = new Set<string>();
  for (const record of patientRecords) {
    for (const item of record.results) {
      if (item.value !== null) {
        presentIds.add(item.parameterId);
      }
    }
  }
  return LAB_PARAMETERS.filter((param) => presentIds.has(param.id));
}

export function getPatientLatestKpis(
  patientRecords: readonly LabRecord[],
  maxCount = 4,
): LabKpiSummary[] {
  const priorityOrder = [
    "hb",
    "wbc",
    "plt",
    "hct",
    "creatinine",
    "crp",
    "potassium",
    "glucose",
  ];
  const summaries: LabKpiSummary[] = [];

  for (const paramId of priorityOrder) {
    const param = getLabParameter(paramId);
    if (!param) continue;
    const series = getParameterTrendSeries(patientRecords, paramId, "all");
    if (series.length === 0) continue;

    const latest = series[series.length - 1];
    const previous = series.length >= 2 ? series[series.length - 2] : null;
    summaries.push({
      parameter: param,
      latestValue: latest.value,
      previousValue: previous ? previous.value : null,
      delta: previous ? latest.value - previous.value : null,
      flag: latest.flag,
      collectedAt: latest.collectedAt,
      recordCount: series.length,
      sparkline: series.slice(-6).map((point) => point.value),
    });
  }

  return summaries.slice(0, maxCount);
}

export function buildEvolutionMatrix(
  patientRecords: readonly LabRecord[],
  categoryFilter: "all" | LabCategory = "all",
): { columns: LabRecord[]; rows: LabMatrixRow[] } {
  const columns = [...patientRecords].sort(
    (a, b) =>
      parseIsoTimestamp(b.collectedAt) - parseIsoTimestamp(a.collectedAt),
  );

  const presentIds = new Set<string>();
  for (const record of columns) {
    for (const item of record.results) {
      if (item.value !== null) {
        presentIds.add(item.parameterId);
      }
    }
  }

  const parameters = LAB_PARAMETERS.filter(
    (param) =>
      presentIds.has(param.id) &&
      (categoryFilter === "all" || param.category === categoryFilter),
  );

  const activeColumns =
    categoryFilter === "all"
      ? columns
      : columns.filter((record) =>
          record.results.some((item) => {
            const def = getLabParameter(item.parameterId);
            return def?.category === categoryFilter && item.value !== null;
          }),
        );

  const rows: LabMatrixRow[] = parameters.map((parameter) => {
    const cells: Record<string, LabMeasurement | undefined> = {};
    const orderedNumericValues: { value: number; flag: LabFlag }[] = [];

    for (const record of activeColumns) {
      const found = record.results.find(
        (item) => item.parameterId === parameter.id,
      );
      if (found) {
        cells[record.id] = found;
        if (found.value !== null) {
          orderedNumericValues.push({ value: found.value, flag: found.flag });
        }
      }
    }

    const latest = orderedNumericValues[0];
    const previous = orderedNumericValues[1];

    return {
      parameter,
      cells,
      latestFlag: latest ? latest.flag : "normal",
      latestValue: latest ? latest.value : null,
      delta: latest && previous ? latest.value - previous.value : null,
    };
  });

  return { columns: activeColumns, rows };
}

export function getPatientLabAlertStats(
  records: readonly LabRecord[],
  patientId: string,
): {
  totalRecords: number;
  abnormalCount: number;
  criticalCount: number;
  latestCollectedAt: string | null;
} {
  const patientRecords = getPatientLabRecords(records, patientId);
  if (patientRecords.length === 0) {
    return {
      totalRecords: 0,
      abnormalCount: 0,
      criticalCount: 0,
      latestCollectedAt: null,
    };
  }

  const latestFlagByParam = new Map<string, LabFlag>();
  for (const record of patientRecords) {
    for (const item of record.results) {
      if (item.value === null) continue;
      if (!latestFlagByParam.has(item.parameterId)) {
        latestFlagByParam.set(item.parameterId, item.flag);
      }
    }
  }

  let abnormalCount = 0;
  let criticalCount = 0;
  for (const flag of latestFlagByParam.values()) {
    if (isAbnormalFlag(flag)) abnormalCount += 1;
    if (isCriticalFlag(flag)) criticalCount += 1;
  }

  return {
    totalRecords: patientRecords.length,
    abnormalCount,
    criticalCount,
    latestCollectedAt: patientRecords[0]?.collectedAt ?? null,
  };
}
