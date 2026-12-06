"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  FlaskConical,
  Pencil,
  Plus,
  Table2,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { LabMatrixTable } from "@/components/test-results/LabMatrixTable";
import { LabTrendChart } from "@/components/test-results/LabTrendChart";
import { cn } from "@/lib/cn";
import {
  formatLabDateTimeFull,
  formatLabValue,
  getLabFlagLabel,
  getPatientAvailableParameters,
  isAbnormalFlag,
  isCriticalFlag,
} from "@/lib/labAnalytics";
import { getLabParameter } from "@/lib/labCatalog";
import type { LabRecord } from "@/types/lab";

type LabSubView = "history" | "matrix" | "trends";

export interface LabPanelViewProps {
  records: readonly LabRecord[];
  onOpenNewResult: (presetPanelId?: string) => void;
  onEditRecord: (record: LabRecord) => void;
  onDeleteRecord: (recordId: string) => void;
}

export function LabPanelView({
  records,
  onOpenNewResult,
  onEditRecord,
  onDeleteRecord,
}: LabPanelViewProps) {
  const [subView, setSubView] = useState<LabSubView>("history");
  const [previousView, setPreviousView] = useState<"history" | "matrix">(
    "history",
  );
  const [selectedParamId, setSelectedParamId] = useState<string>("hb");

  const availableParameters = useMemo(
    () => getPatientAvailableParameters(records),
    [records],
  );

  const effectiveParamId = useMemo(() => {
    if (availableParameters.some((p) => p.id === selectedParamId)) {
      return selectedParamId;
    }
    return availableParameters[0]?.id ?? "hb";
  }, [availableParameters, selectedParamId]);

  if (records.length === 0) {
    return (
      <Card className="animate-fade-up p-6 sm:p-10">
        <EmptyState
          icon={<FlaskConical className="h-7 w-7" strokeWidth={1.75} />}
          title="Sin resultados de laboratorio registrados"
          description="Agrega el primer resultado de laboratorio para habilitar los controles, la sábana evolutiva y las tendencias interactivas."
          action={
            <Button onClick={() => onOpenNewResult("hemograma")}>
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>Agregar Nuevo Resultado</span>
            </Button>
          }
        />
      </Card>
    );
  }

  function handleInspectTrend(parameterId: string) {
    if (subView === "history" || subView === "matrix") {
      setPreviousView(subView);
    }
    setSelectedParamId(parameterId);
    setSubView("trends");
  }

  return (
    <div className="space-y-4">
      {/* Barra única: Controles (primero) | Sábana Evolutiva + Alertas + Agregar Nuevo Resultado */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="border-border bg-surface inline-flex flex-wrap items-center gap-1 rounded-2xl border p-1 shadow-xs"
            role="tablist"
            aria-label="Vistas de laboratorio"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subView === "history"}
              onClick={() => setSubView("history")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                subView === "history"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <ClipboardList className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Controles ({records.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subView === "matrix"}
              onClick={() => setSubView("matrix")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                subView === "matrix"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Table2 className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Sábana Evolutiva</span>
            </button>
          </div>

          {subView === "trends" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSubView(previousView)}
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
              <span>
                Volver a{" "}
                {previousView === "matrix" ? "Sábana Evolutiva" : "Controles"}
              </span>
            </Button>
          ) : null}
        </div>

        <Button onClick={() => onOpenNewResult("hemograma")}>
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Agregar Nuevo Resultado</span>
        </Button>
      </div>

      {/* Contenido activo en la página normal */}
      {subView === "trends" ? (
        <div key="trends" className="animate-fade-up">
          <LabTrendChart
            records={records}
            availableParameters={availableParameters}
            selectedParameterId={effectiveParamId}
            onOpenNewResult={onOpenNewResult}
          />
        </div>
      ) : subView === "history" ? (
        <div key="history" className="animate-fade-up space-y-3">
          {records.map((record, idx) => {
            const recordAbnormalCount = record.results.filter(
              (item) => item.value !== null && isAbnormalFlag(item.flag),
            ).length;
            const recordCriticalCount = record.results.filter(
              (item) => item.value !== null && isCriticalFlag(item.flag),
            ).length;

            return (
              <Card
                key={record.id}
                style={{ animationDelay: `${idx * 35}ms` }}
                className="animate-fade-up p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-foreground text-sm font-bold">
                        {record.panelTitle}
                      </h3>
                      <Badge variant="neutral" className="tabular-nums">
                        <CalendarClock className="h-3 w-3" strokeWidth={1.75} />
                        <span>{formatLabDateTimeFull(record.collectedAt)}</span>
                      </Badge>
                      {recordCriticalCount > 0 ? (
                        <Badge variant="alert" className="tabular-nums">
                          <AlertTriangle
                            className="h-3 w-3"
                            strokeWidth={2.25}
                          />
                          <span>
                            {recordAbnormalCount} fuera de rango (
                            {recordCriticalCount} crítico
                            {recordCriticalCount === 1 ? "" : "s"})
                          </span>
                        </Badge>
                      ) : recordAbnormalCount > 0 ? (
                        <Badge variant="pending" className="tabular-nums">
                          <AlertTriangle
                            className="h-3 w-3"
                            strokeWidth={2.25}
                          />
                          <span>{recordAbnormalCount} fuera de rango</span>
                        </Badge>
                      ) : null}
                    </div>
                    {record.notes ? (
                      <p className="text-muted-foreground mt-1 text-xs">
                        {record.notes}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEditRecord(record)}
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Editar</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="alert"
                      onClick={() => onDeleteRecord(record.id)}
                      aria-label={`Eliminar control ${record.panelTitle}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {record.results.map((item) => {
                    const def = getLabParameter(item.parameterId);
                    if (!def || item.value === null) return null;
                    return (
                      <button
                        key={item.parameterId}
                        type="button"
                        onClick={() => handleInspectTrend(item.parameterId)}
                        title={`Ver tendencia de ${def.name}`}
                        className={cn(
                          "cursor-pointer rounded-xl border p-2.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-xs",
                          item.flag === "normal"
                            ? "border-border bg-muted/40 hover:border-primary-border"
                            : isCriticalFlag(item.flag)
                              ? "border-status-alert-border bg-status-alert-soft/60"
                              : "border-status-pending-border bg-status-pending-soft/60",
                        )}
                      >
                        <div className="text-muted-foreground truncate text-[11px] font-semibold">
                          {def.name}
                        </div>
                        <div className="mt-0.5 flex items-baseline justify-between gap-1">
                          <span className="text-foreground text-sm font-bold tabular-nums">
                            {formatLabValue(item.value, def.decimals)}{" "}
                            <span className="text-muted-foreground text-[11px] font-normal">
                              {def.unit}
                            </span>
                          </span>
                          {item.flag !== "normal" ? (
                            <span
                              className={cn(
                                "text-[10px] font-bold",
                                isCriticalFlag(item.flag)
                                  ? "text-status-alert"
                                  : "text-status-pending",
                              )}
                            >
                              {getLabFlagLabel(item.flag)}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div key="matrix" className="animate-fade-up">
          <LabMatrixTable
            records={records}
            onInspectParameterTrend={handleInspectTrend}
            onEditRecord={onEditRecord}
            onDeleteRecord={onDeleteRecord}
          />
        </div>
      )}
    </div>
  );
}
