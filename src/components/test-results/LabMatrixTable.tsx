"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  Minus,
  Pencil,
  Save,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { cn } from "@/lib/cn";
import {
  buildEvolutionMatrix,
  evaluateLabFlag,
  formatLabDateShort,
  formatLabDelta,
  formatLabTimeShort,
  formatLabValue,
  formatReferenceRange,
  getCurrentLocalDateTimeInput,
  getLabFlagLabel,
  isCriticalFlag,
} from "@/lib/labAnalytics";
import { getLabCategoryLabel, LAB_CATEGORY_LABELS } from "@/lib/labCatalog";
import { normalizeSearchText } from "@/lib/workflow";
import type {
  LabCategory,
  LabFlag,
  LabMeasurement,
  LabRecord,
  NewLabRecordPayload,
} from "@/types/lab";

export interface LabMatrixTableProps {
  patientId: string;
  records: readonly LabRecord[];
  searchQuery?: string;
  onInspectParameterTrend: (parameterId: string) => void;
  onQuickCreateRecord: (payload: NewLabRecordPayload) => void;
  onEditRecord: (record: LabRecord) => void;
  onDeleteRecord: (recordId: string) => void;
}

function getCellToneClasses(flag: LabFlag): string {
  if (flag === "normal") {
    return "text-foreground bg-transparent";
  }
  if (isCriticalFlag(flag)) {
    return "bg-status-alert-soft text-status-alert border border-status-alert-border font-bold";
  }
  return "bg-status-pending-soft text-status-pending border border-status-pending-border font-bold";
}

export function LabMatrixTable({
  patientId,
  records,
  searchQuery = "",
  onInspectParameterTrend,
  onQuickCreateRecord,
  onEditRecord,
  onDeleteRecord,
}: LabMatrixTableProps) {
  const [categoryFilter, setCategoryFilter] = useState<"all" | LabCategory>(
    "all",
  );
  const [quickDate, setQuickDate] = useState<string>(() =>
    getCurrentLocalDateTimeInput(),
  );
  const [quickValues, setQuickValues] = useState<Record<string, string>>({});

  const presentCategories = useMemo(() => {
    const categories = new Set<LabCategory>();
    const allMatrix = buildEvolutionMatrix(records, "all");
    for (const row of allMatrix.rows) {
      categories.add(row.parameter.category);
    }
    return Array.from(categories);
  }, [records]);

  const effectiveFilter =
    categoryFilter === "all" || presentCategories.includes(categoryFilter)
      ? categoryFilter
      : "all";

  const { columns, rows: allRows } = useMemo(
    () => buildEvolutionMatrix(records, effectiveFilter),
    [records, effectiveFilter],
  );

  const rows = useMemo(() => {
    const normalized = normalizeSearchText(searchQuery);
    if (!normalized) return allRows;
    return allRows.filter((row) =>
      normalizeSearchText(
        `${row.parameter.name} ${row.parameter.shortName} ${row.parameter.aliases.join(" ")}`,
      ).includes(normalized),
    );
  }, [allRows, searchQuery]);

  const quickFilledCount = useMemo(() => {
    let count = 0;
    for (const row of rows) {
      const raw = quickValues[row.parameter.id]?.trim();
      if (!raw) continue;
      const num = Number(raw.replace(",", "."));
      if (!Number.isNaN(num) && num >= 0) count += 1;
    }
    return count;
  }, [rows, quickValues]);

  function handleQuickSave() {
    const measurements: LabMeasurement[] = [];
    for (const row of rows) {
      const raw = quickValues[row.parameter.id]?.trim();
      if (!raw) continue;
      const num = Number(raw.replace(",", "."));
      if (Number.isNaN(num) || num < 0) continue;
      measurements.push({
        parameterId: row.parameter.id,
        value: num,
        unit: row.parameter.unit,
        flag: evaluateLabFlag(row.parameter.id, num),
      });
    }
    if (measurements.length === 0) return;

    const panelTitle =
      effectiveFilter === "all"
        ? "Control Rápido"
        : LAB_CATEGORY_LABELS[effectiveFilter];

    onQuickCreateRecord({
      patientId,
      panelId: effectiveFilter === "hematology" ? "hemograma" : "quick",
      panelTitle,
      collectedAt: quickDate || getCurrentLocalDateTimeInput(),
      source: "manual",
      results: measurements,
    });
    setQuickValues({});
    setQuickDate(getCurrentLocalDateTimeInput());
  }

  if (records.length === 0) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" strokeWidth={1.75} />}
          title="Sin controles registrados"
          description="Cuando agregues un hemograma o perfil bioquímico aparecerá aquí la sábana evolutiva comparando fechas."
        />
      </Card>
    );
  }

  return (
    <Card className="animate-fade-up overflow-hidden">
      {/* Tabla matricial con primera columna fija */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-border bg-muted/80 text-muted-foreground border-b text-xs font-semibold">
              <th
                scope="col"
                className="bg-muted border-border sticky left-0 z-10 min-w-[185px] border-r px-3.5 py-2.5 align-top sm:min-w-[220px]"
              >
                <div className="flex flex-col gap-1.5">
                  <span className="uppercase">Parámetro / Referencia</span>
                  <select
                    value={effectiveFilter}
                    onChange={(event) =>
                      setCategoryFilter(
                        event.target.value as "all" | LabCategory,
                      )
                    }
                    aria-label="Filtrar por área de laboratorio"
                    className="border-border bg-card text-foreground focus-visible:ring-primary w-full cursor-pointer rounded-lg border px-2 py-1 text-xs font-semibold normal-case focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <option value="all">Todas ({rows.length})</option>
                    {presentCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {LAB_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </th>
              <th
                scope="col"
                className="min-w-[84px] px-3 py-3 text-center uppercase"
              >
                Tendencia
              </th>
              <th
                scope="col"
                className="bg-primary-soft/50 border-border min-w-[148px] border-r px-2.5 py-2 text-center align-top"
              >
                <div className="flex flex-col items-center gap-1.5">
                  <span className="text-primary text-[11px] font-bold tracking-wide uppercase">
                    + Nuevo registro
                  </span>
                  <input
                    type="datetime-local"
                    value={quickDate}
                    onChange={(event) => setQuickDate(event.target.value)}
                    aria-label="Fecha y hora del nuevo control rápido"
                    className="border-border bg-card text-foreground focus-visible:ring-primary w-full rounded-lg border px-1.5 py-1 text-[11px] font-medium tabular-nums focus-visible:ring-2 focus-visible:outline-none"
                  />
                  <Button
                    size="sm"
                    onClick={handleQuickSave}
                    disabled={quickFilledCount === 0}
                    className="w-full py-1 text-[11px]"
                  >
                    <Save className="h-3 w-3 shrink-0" strokeWidth={2} />
                    <span>
                      Guardar
                      {quickFilledCount > 0 ? ` (${quickFilledCount})` : ""}
                    </span>
                  </Button>
                </div>
              </th>
              {columns.map((record, colIndex) => (
                <th
                  key={record.id}
                  scope="col"
                  className={cn(
                    "min-w-[118px] px-3 py-2.5 text-center align-middle",
                    colIndex === 0 && "bg-primary-soft/60",
                  )}
                >
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={cn(
                          "text-sm font-bold tabular-nums",
                          colIndex === 0 ? "text-primary" : "text-foreground",
                        )}
                      >
                        {formatLabDateShort(record.collectedAt)}
                      </span>
                      <span className="text-muted-foreground text-xs font-medium tabular-nums">
                        {formatLabTimeShort(record.collectedAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEditRecord(record)}
                        title={`Editar ${record.panelTitle}`}
                        aria-label={`Editar control del ${formatLabDateShort(record.collectedAt)}`}
                        className="border-border bg-card text-muted-foreground hover:border-primary hover:text-primary cursor-pointer rounded-lg border p-1.5 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(record.id)}
                        title={`Eliminar ${record.panelTitle}`}
                        aria-label={`Eliminar control del ${formatLabDateShort(record.collectedAt)}`}
                        className="border-border bg-card text-muted-foreground hover:border-status-alert-border hover:text-status-alert cursor-pointer rounded-lg border p-1.5 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-border divide-y text-sm">
            {rows.map((row) => (
              <tr
                key={row.parameter.id}
                className="group hover:bg-card-hover transition-colors"
              >
                <td className="bg-card group-hover:bg-card-hover border-border sticky left-0 z-10 border-r px-3.5 py-2.5 transition-colors">
                  <button
                    type="button"
                    onClick={() => onInspectParameterTrend(row.parameter.id)}
                    className="focus-visible:ring-primary flex w-full cursor-pointer flex-col items-start text-left focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-foreground group-hover:text-primary font-semibold transition-colors">
                        {row.parameter.name}
                      </span>
                      {row.parameter.category !== "hematology" ? (
                        <Badge variant="neutral" className="text-[10px]">
                          {
                            getLabCategoryLabel(row.parameter.category).split(
                              " ",
                            )[0]
                          }
                        </Badge>
                      ) : null}
                    </div>
                    <span className="text-muted-foreground text-[11px] tabular-nums">
                      Ref: {formatReferenceRange(row.parameter)}
                    </span>
                  </button>
                </td>

                <td className="px-2.5 py-2.5 text-center">
                  <span className="border-primary-border bg-primary-soft text-primary inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold tabular-nums">
                    {row.delta !== null && row.delta < 0 ? (
                      <TrendingDown
                        className="h-3 w-3 shrink-0"
                        strokeWidth={2}
                      />
                    ) : row.delta !== null && row.delta === 0 ? (
                      <Minus className="h-3 w-3 shrink-0" strokeWidth={2} />
                    ) : (
                      <TrendingUp
                        className="h-3 w-3 shrink-0"
                        strokeWidth={2}
                      />
                    )}
                    <span>
                      {row.delta !== null
                        ? formatLabDelta(row.delta, row.parameter.decimals)
                        : "—"}
                    </span>
                  </span>
                </td>

                {/* Celda de ingreso rápido en línea */}
                <td className="bg-primary-soft/20 border-border border-r px-2 py-1.5 text-center">
                  {(() => {
                    const raw = quickValues[row.parameter.id] ?? "";
                    const trimmed = raw.trim();
                    const num =
                      trimmed.length > 0
                        ? Number(trimmed.replace(",", "."))
                        : null;
                    const valid =
                      num !== null && !Number.isNaN(num) && num >= 0;
                    const flag = valid
                      ? evaluateLabFlag(row.parameter.id, num)
                      : null;

                    return (
                      <input
                        type="text"
                        inputMode="decimal"
                        value={raw}
                        onChange={(event) =>
                          setQuickValues((prev) => ({
                            ...prev,
                            [row.parameter.id]: event.target.value,
                          }))
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && quickFilledCount > 0) {
                            event.preventDefault();
                            handleQuickSave();
                          }
                        }}
                        placeholder="—"
                        aria-label={`Nuevo valor para ${row.parameter.name} (${row.parameter.unit})`}
                        className={cn(
                          "focus-visible:ring-primary w-24 rounded-lg border px-2 py-1 text-center text-xs font-semibold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none",
                          flag === null
                            ? "border-border bg-card text-foreground placeholder:text-muted-foreground/50"
                            : flag === "normal"
                              ? "border-status-done-border bg-status-done-soft/60 text-status-done"
                              : isCriticalFlag(flag)
                                ? "border-status-alert-border bg-status-alert-soft/70 text-status-alert"
                                : "border-status-pending-border bg-status-pending-soft/70 text-status-pending",
                        )}
                      />
                    );
                  })()}
                </td>

                {columns.map((record, colIndex) => {
                  const cell = row.cells[record.id];
                  if (!cell || cell.value === null) {
                    return (
                      <td
                        key={record.id}
                        className={cn(
                          "text-muted-foreground/50 px-3 py-2.5 text-center text-xs",
                          colIndex === 0 && "bg-primary-soft/25",
                        )}
                      >
                        —
                      </td>
                    );
                  }

                  const isHigh =
                    cell.flag === "high" || cell.flag === "critical_high";
                  const isLow =
                    cell.flag === "low" || cell.flag === "critical_low";

                  return (
                    <td
                      key={record.id}
                      className={cn(
                        "px-2.5 py-2 text-center",
                        colIndex === 0 && "bg-primary-soft/25",
                      )}
                    >
                      <span
                        title={`${row.parameter.name}: ${formatLabValue(cell.value, row.parameter.decimals)} ${row.parameter.unit} (${getLabFlagLabel(cell.flag)})`}
                        className={cn(
                          "inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs tabular-nums",
                          getCellToneClasses(cell.flag),
                        )}
                      >
                        <span>
                          {formatLabValue(cell.value, row.parameter.decimals)}
                        </span>
                        {isHigh ? (
                          <ArrowUp
                            className="h-3 w-3 shrink-0"
                            strokeWidth={2.25}
                          />
                        ) : isLow ? (
                          <ArrowDown
                            className="h-3 w-3 shrink-0"
                            strokeWidth={2.25}
                          />
                        ) : null}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
