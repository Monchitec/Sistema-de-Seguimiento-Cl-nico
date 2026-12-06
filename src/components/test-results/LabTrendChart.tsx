"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Minus,
  Plus,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { cn } from "@/lib/cn";
import {
  formatLabDateShort,
  formatLabDateTimeFull,
  formatLabDelta,
  formatLabTimeShort,
  formatLabValue,
  formatReferenceRange,
  getLabFlagLabel,
  getParameterTrendSeries,
  isCriticalFlag,
  type LabTrendPoint,
  type TrendRangeDays,
} from "@/lib/labAnalytics";
import type { LabFlag, LabParameterDefinition, LabRecord } from "@/types/lab";

export interface LabTrendChartProps {
  records: readonly LabRecord[];
  availableParameters: readonly LabParameterDefinition[];
  selectedParameterId: string;
  onOpenNewResult: (presetPanelId?: string) => void;
}

const RANGE_OPTIONS: readonly { key: TrendRangeDays; label: string }[] = [
  { key: "all", label: "Todo" },
  { key: 2, label: "48 h" },
  { key: 7, label: "7 días" },
  { key: 30, label: "30 días" },
];

function getFlagBadgeVariant(flag: LabFlag): "done" | "pending" | "alert" {
  if (flag === "normal") return "done";
  if (isCriticalFlag(flag)) return "alert";
  return "pending";
}

function getPointStrokeToken(flag: LabFlag): string {
  if (flag === "normal") return "var(--status-done)";
  if (isCriticalFlag(flag)) return "var(--status-alert)";
  return "var(--status-pending)";
}

function buildSmoothPath(points: readonly { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

export function LabTrendChart({
  records,
  availableParameters,
  selectedParameterId,
  onOpenNewResult,
}: LabTrendChartProps) {
  const [rangeDays, setRangeDays] = useState<TrendRangeDays>("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeParam = useMemo(
    () =>
      availableParameters.find((p) => p.id === selectedParameterId) ??
      availableParameters[0] ??
      null,
    [availableParameters, selectedParameterId],
  );

  const series = useMemo<LabTrendPoint[]>(() => {
    if (!activeParam) return [];
    return getParameterTrendSeries(records, activeParam.id, rangeDays);
  }, [records, activeParam, rangeDays]);

  const effectiveActiveIndex =
    activeIndex !== null && activeIndex < series.length
      ? activeIndex
      : series.length > 0
        ? series.length - 1
        : null;

  const focusedPoint =
    effectiveActiveIndex !== null ? series[effectiveActiveIndex] : null;

  const chartGeometry = useMemo(() => {
    if (!activeParam || series.length === 0) return null;

    const width = 680;
    const height = 270;
    const padLeft = 52;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 46;
    const plotWidth = width - padLeft - padRight;
    const plotHeight = height - padTop - padBottom;

    const values = series.map((p) => p.value);
    const rawMin = Math.min(...values, activeParam.refMin);
    const rawMax = Math.max(...values, activeParam.refMax);
    const span = Math.max(rawMax - rawMin, activeParam.refMax * 0.25, 1);
    const yMin = Math.max(0, rawMin - span * 0.18);
    const yMax = rawMax + span * 0.18;
    const yRange = Math.max(yMax - yMin, 0.5);

    const toY = (val: number) =>
      padTop + plotHeight - ((val - yMin) / yRange) * plotHeight;

    const toX = (idx: number) => {
      if (series.length === 1) return padLeft + plotWidth / 2;
      return padLeft + (idx / (series.length - 1)) * plotWidth;
    };

    const coords = series.map((point, index) => ({
      x: toX(index),
      y: toY(point.value),
      point,
      index,
    }));

    const linePath = buildSmoothPath(coords);
    const baselineY = padTop + plotHeight;
    const areaPath =
      coords.length >= 2
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`
        : "";

    const refTopY = toY(activeParam.refMax);
    const refBottomY = toY(activeParam.refMin);
    const refBandHeight = Math.max(refBottomY - refTopY, 2);

    const yTickCount = 4;
    const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) => {
      const value = yMin + (yRange * i) / yTickCount;
      return { value, y: toY(value) };
    });

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotWidth,
      plotHeight,
      baselineY,
      coords,
      linePath,
      areaPath,
      refTopY,
      refBottomY,
      refBandHeight,
      yTicks,
    };
  }, [activeParam, series]);

  if (!activeParam) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" strokeWidth={1.75} />}
          title="Sin datos para graficar tendencias"
          description="Registra al menos un hemograma o control de hemoglobina para visualizar la curva evolutiva del paciente."
          action={
            <Button onClick={() => onOpenNewResult("hemograma")}>
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>Registrar Hemograma</span>
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Gráfico principal SVG + Panel de inspección del punto activo */}
      <Card className="overflow-hidden p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-foreground text-base font-bold tracking-tight sm:text-lg">
                {activeParam.name}
              </h3>
              <Badge variant="neutral">{activeParam.unit}</Badge>
              <Badge variant="done">
                <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                <span>Ref: {formatReferenceRange(activeParam)}</span>
              </Badge>
            </div>

            <div
              className="border-border bg-muted inline-flex items-center rounded-xl border p-0.5"
              role="group"
              aria-label="Rango de tiempo del gráfico"
            >
              {RANGE_OPTIONS.map((option) => {
                const selected = rangeDays === option.key;
                return (
                  <button
                    key={String(option.key)}
                    type="button"
                    onClick={() => {
                      setRangeDays(option.key);
                      setActiveIndex(null);
                    }}
                    aria-pressed={selected}
                    className={cn(
                      "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                      selected
                        ? "bg-card text-primary shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {focusedPoint ? (
            <div
              key={`${activeParam.id}-${focusedPoint.recordId}`}
              className="border-border bg-muted/60 animate-fade-up flex flex-wrap items-center gap-3 rounded-2xl border px-3.5 py-2"
            >
              <div>
                <div className="text-muted-foreground text-[11px] font-medium tabular-nums">
                  {formatLabDateTimeFull(focusedPoint.collectedAt)}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-foreground text-xl font-bold tracking-tight tabular-nums">
                    {formatLabValue(focusedPoint.value, activeParam.decimals)}
                  </span>
                  <span className="text-muted-foreground text-xs font-medium">
                    {activeParam.unit}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1">
                <Badge variant={getFlagBadgeVariant(focusedPoint.flag)}>
                  {focusedPoint.flag === "high" ||
                  focusedPoint.flag === "critical_high" ? (
                    <ArrowUp className="h-3 w-3" strokeWidth={2.25} />
                  ) : focusedPoint.flag === "low" ||
                    focusedPoint.flag === "critical_low" ? (
                    <ArrowDown className="h-3 w-3" strokeWidth={2.25} />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" strokeWidth={2.25} />
                  )}
                  <span>{getLabFlagLabel(focusedPoint.flag)}</span>
                </Badge>

                <span className="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums">
                  {focusedPoint.deltaFromPrev === null ? (
                    <Minus className="h-3 w-3" strokeWidth={2} />
                  ) : focusedPoint.deltaFromPrev > 0 ? (
                    <ArrowUp
                      className="text-primary h-3 w-3"
                      strokeWidth={2.25}
                    />
                  ) : focusedPoint.deltaFromPrev < 0 ? (
                    <ArrowDown
                      className="text-primary h-3 w-3"
                      strokeWidth={2.25}
                    />
                  ) : (
                    <Minus className="h-3 w-3" strokeWidth={2} />
                  )}
                  <span>
                    {formatLabDelta(
                      focusedPoint.deltaFromPrev,
                      activeParam.decimals,
                    )}{" "}
                    {focusedPoint.deltaFromPrev !== null
                      ? activeParam.unit
                      : ""}
                  </span>
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {chartGeometry ? (
          <div className="relative w-full overflow-x-auto">
            <svg
              key={`${activeParam.id}-${rangeDays}-${series.length}`}
              viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
              role="img"
              aria-label={`Gráfico de tendencia de ${activeParam.name}`}
              className="h-auto min-h-[220px] w-full min-w-[340px] select-none"
            >
              <defs>
                <linearGradient
                  id="ssc-lab-area-grad"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="var(--primary)"
                    stopOpacity="0.24"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--primary)"
                    stopOpacity="0.01"
                  />
                </linearGradient>
              </defs>

              {/* Líneas horizontales guía y etiquetas eje Y */}
              {chartGeometry.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={chartGeometry.padLeft}
                    x2={chartGeometry.width - chartGeometry.padRight}
                    y1={tick.y}
                    y2={tick.y}
                    stroke="var(--border)"
                    strokeWidth="1"
                    strokeDasharray={idx === 0 ? undefined : "3 4"}
                  />
                  <text
                    x={chartGeometry.padLeft - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    fill="var(--muted-foreground)"
                    fontSize="11"
                    className="tabular-nums"
                  >
                    {tick.value.toFixed(activeParam.decimals)}
                  </text>
                </g>
              ))}

              {/* Banda sombreada de rango de referencia normal */}
              <rect
                x={chartGeometry.padLeft}
                y={chartGeometry.refTopY}
                width={chartGeometry.plotWidth}
                height={chartGeometry.refBandHeight}
                rx="4"
                fill="var(--status-done)"
                fillOpacity="0.10"
              />
              <line
                x1={chartGeometry.padLeft}
                x2={chartGeometry.width - chartGeometry.padRight}
                y1={chartGeometry.refTopY}
                y2={chartGeometry.refTopY}
                stroke="var(--status-done)"
                strokeOpacity="0.55"
                strokeWidth="1.25"
                strokeDasharray="5 4"
              />
              <line
                x1={chartGeometry.padLeft}
                x2={chartGeometry.width - chartGeometry.padRight}
                y1={chartGeometry.refBottomY}
                y2={chartGeometry.refBottomY}
                stroke="var(--status-done)"
                strokeOpacity="0.55"
                strokeWidth="1.25"
                strokeDasharray="5 4"
              />
              <text
                x={chartGeometry.width - chartGeometry.padRight - 4}
                y={chartGeometry.refTopY - 5}
                textAnchor="end"
                fill="var(--status-done)"
                fontSize="10"
                fontWeight="600"
              >
                Rango normal ({activeParam.refMin}–{activeParam.refMax})
              </text>

              {/* Guía vertical del punto activo */}
              {effectiveActiveIndex !== null &&
              chartGeometry.coords[effectiveActiveIndex] ? (
                <line
                  x1={chartGeometry.coords[effectiveActiveIndex].x}
                  x2={chartGeometry.coords[effectiveActiveIndex].x}
                  y1={chartGeometry.padTop}
                  y2={chartGeometry.baselineY}
                  stroke="var(--primary)"
                  strokeOpacity="0.35"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              ) : null}

              {/* Área bajo la curva */}
              {chartGeometry.areaPath ? (
                <path
                  d={chartGeometry.areaPath}
                  fill="url(#ssc-lab-area-grad)"
                  className="animate-area-in"
                />
              ) : null}

              {/* Curva animada de tendencia */}
              {chartGeometry.coords.length >= 2 ? (
                <path
                  d={chartGeometry.linePath}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={100}
                  className="animate-trend-draw"
                />
              ) : null}

              {/* Puntos interactivos y etiquetas X */}
              {chartGeometry.coords.map(({ x, y, point, index }) => {
                const isSelected = effectiveActiveIndex === index;
                const strokeToken = getPointStrokeToken(point.flag);

                return (
                  <g
                    key={point.recordId}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => setActiveIndex(index)}
                    className="cursor-pointer"
                  >
                    {/* Área táctil amplia invisible */}
                    <circle cx={x} cy={y} r="18" fill="transparent" />

                    {/* Halo del punto seleccionado */}
                    {isSelected ? (
                      <circle
                        cx={x}
                        cy={y}
                        r="11"
                        fill={strokeToken}
                        fillOpacity="0.18"
                      />
                    ) : null}

                    {/* Punto de dato */}
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? "6.5" : "5"}
                      fill="var(--card)"
                      stroke={strokeToken}
                      strokeWidth={isSelected ? "3.2" : "2.6"}
                      style={{ animationDelay: `${index * 70}ms` }}
                      className="animate-dot-pop"
                    />

                    {/* Etiqueta numérica sobre el punto */}
                    <text
                      x={x}
                      y={y - 12}
                      textAnchor="middle"
                      fill={
                        isSelected
                          ? "var(--foreground)"
                          : "var(--muted-foreground)"
                      }
                      fontSize={isSelected ? "12" : "11"}
                      fontWeight={isSelected ? "700" : "600"}
                      className="tabular-nums"
                    >
                      {formatLabValue(point.value, activeParam.decimals)}
                    </text>

                    {/* Fecha y hora en eje X */}
                    <text
                      x={x}
                      y={chartGeometry.baselineY + 17}
                      textAnchor="middle"
                      fill={
                        isSelected
                          ? "var(--primary)"
                          : "var(--muted-foreground)"
                      }
                      fontSize="11"
                      fontWeight={isSelected ? "700" : "500"}
                      className="tabular-nums"
                    >
                      {formatLabDateShort(point.collectedAt)}
                    </text>
                    <text
                      x={x}
                      y={chartGeometry.baselineY + 31}
                      textAnchor="middle"
                      fill="var(--muted-foreground)"
                      fontSize="10"
                      className="tabular-nums"
                    >
                      {formatLabTimeShort(point.collectedAt)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        ) : null}

        {/* Pie contextual del punto seleccionado */}
        {focusedPoint ? (
          <div className="border-border bg-muted/40 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Activity
                className="text-primary h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
              />
              <span className="text-foreground font-semibold">
                {focusedPoint.panelTitle}
              </span>
              {focusedPoint.notes ? (
                <>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground">
                    {focusedPoint.notes}
                  </span>
                </>
              ) : null}
            </div>

            {series.length === 1 ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  onOpenNewResult(
                    activeParam.id === "hb" || activeParam.id === "hct"
                      ? "hb_control"
                      : "hemograma",
                  )
                }
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Agregar control para ver curva</span>
              </Button>
            ) : (
              <span className="text-muted-foreground inline-flex items-center gap-1 tabular-nums">
                <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{series.length} mediciones en el periodo</span>
              </span>
            )}
          </div>
        ) : null}
      </Card>
    </div>
  );
}
