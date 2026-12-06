"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  Pencil,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { cn } from "@/lib/cn";
import {
  buildEvolutionMatrix,
  formatLabDateShort,
  formatLabDelta,
  formatLabTimeShort,
  formatLabValue,
  formatReferenceRange,
  getLabFlagLabel,
  isCriticalFlag,
} from "@/lib/labAnalytics";
import { getLabCategoryLabel, LAB_CATEGORY_LABELS } from "@/lib/labCatalog";
import type { LabCategory, LabFlag, LabRecord } from "@/types/lab";

export interface LabMatrixTableProps {
  records: readonly LabRecord[];
  onInspectParameterTrend: (parameterId: string) => void;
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
  records,
  onInspectParameterTrend,
  onEditRecord,
  onDeleteRecord,
}: LabMatrixTableProps) {
  const [categoryFilter, setCategoryFilter] = useState<"all" | LabCategory>(
    "all",
  );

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

  const { columns, rows } = useMemo(
    () => buildEvolutionMatrix(records, effectiveFilter),
    [records, effectiveFilter],
  );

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
      {/* Cabecera de filtros por área de laboratorio */}
      <div className="border-border flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            aria-pressed={effectiveFilter === "all"}
            className={cn(
              "cursor-pointer rounded-xl border px-3 py-1 text-xs font-semibold transition-colors",
              effectiveFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            Todas las áreas ({rows.length})
          </button>
          {presentCategories.map((cat) => {
            const active = effectiveFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                aria-pressed={active}
                className={cn(
                  "cursor-pointer rounded-xl border px-3 py-1 text-xs font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {LAB_CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <span className="text-muted-foreground text-xs">
          Pulsa cualquier parámetro para abrir su gráfico de tendencia
        </span>
      </div>

      {/* Tabla matricial con primera columna fija */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-border bg-muted/80 text-muted-foreground border-b text-xs font-semibold">
              <th
                scope="col"
                className="bg-muted border-border sticky left-0 z-10 min-w-[185px] border-r px-3.5 py-3 uppercase sm:min-w-[220px]"
              >
                Parámetro / Referencia
              </th>
              <th
                scope="col"
                className="min-w-[84px] px-3 py-3 text-center uppercase"
              >
                Tendencia
              </th>
              {columns.map((record, colIndex) => (
                <th
                  key={record.id}
                  scope="col"
                  className={cn(
                    "min-w-[118px] px-3 py-2.5 text-center align-top",
                    colIndex === 0 && "bg-primary-soft/60",
                  )}
                >
                  <div className="flex flex-col items-center gap-0.5">
                    <div className="flex items-center gap-1">
                      <span
                        className={cn(
                          "text-xs font-bold tabular-nums",
                          colIndex === 0 ? "text-primary" : "text-foreground",
                        )}
                      >
                        {formatLabDateShort(record.collectedAt)}
                      </span>
                      <span className="text-muted-foreground text-[11px] font-medium tabular-nums">
                        {formatLabTimeShort(record.collectedAt)}
                      </span>
                    </div>

                    <span className="text-muted-foreground max-w-[110px] truncate text-[10px] font-medium">
                      {record.panelTitle}
                    </span>

                    <div className="mt-1 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditRecord(record)}
                        title={`Editar ${record.panelTitle}`}
                        aria-label={`Editar control del ${formatLabDateShort(record.collectedAt)}`}
                        className="border-border bg-card text-muted-foreground hover:border-primary hover:text-primary cursor-pointer rounded-lg border p-1 transition-colors"
                      >
                        <Pencil className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(record.id)}
                        title={`Eliminar ${record.panelTitle}`}
                        aria-label={`Eliminar control del ${formatLabDateShort(record.collectedAt)}`}
                        className="border-border bg-card text-muted-foreground hover:border-status-alert-border hover:text-status-alert cursor-pointer rounded-lg border p-1 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" strokeWidth={1.75} />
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
                      <Badge variant="neutral" className="text-[10px]">
                        {
                          getLabCategoryLabel(row.parameter.category).split(
                            " ",
                          )[0]
                        }
                      </Badge>
                    </div>
                    <span className="text-muted-foreground text-[11px] tabular-nums">
                      Ref: {formatReferenceRange(row.parameter)}
                    </span>
                  </button>
                </td>

                <td className="px-2.5 py-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => onInspectParameterTrend(row.parameter.id)}
                    title={`Ver curva de tendencia de ${row.parameter.name}`}
                    className="border-primary-border bg-primary-soft text-primary hover:bg-primary hover:text-primary-foreground inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold tabular-nums transition-colors"
                  >
                    <TrendingUp className="h-3 w-3 shrink-0" strokeWidth={2} />
                    <span>
                      {row.delta !== null
                        ? formatLabDelta(row.delta, row.parameter.decimals)
                        : "Ver"}
                    </span>
                  </button>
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
