"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CalendarDays,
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
  evaluateLabFlag,
  formatLabDateShort,
  formatLabDateTimeFull,
  formatLabDelta,
  formatLabTimeShort,
  formatLabValue,
  formatReferenceRange,
  getCurrentLocalDateTimeInput,
  getLabFlagLabel,
  getParameterTrendSeries,
  isCriticalFlag,
  type LabTrendPoint,
} from "@/lib/labAnalytics";
import type {
  LabFlag,
  LabParameterDefinition,
  LabRecord,
  NewLabRecordPayload,
} from "@/types/lab";

export interface LabTrendChartProps {
  patientId: string;
  records: readonly LabRecord[];
  availableParameters: readonly LabParameterDefinition[];
  selectedParameterId: string;
  onQuickCreateRecord: (payload: NewLabRecordPayload) => void;
  onOpenNewResult: (presetPanelId?: string) => void;
}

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
  patientId,
  records,
  availableParameters,
  selectedParameterId,
  onQuickCreateRecord,
  onOpenNewResult,
}: LabTrendChartProps) {
  const [selectedDateKey, setSelectedDateKey] = useState<string>("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [quickValue, setQuickValue] = useState("");
  const [quickDate, setQuickDate] = useState(() =>
    getCurrentLocalDateTimeInput(),
  );

  const activeParam = useMemo(
    () =>
      availableParameters.find((p) => p.id === selectedParameterId) ??
      availableParameters[0] ??
      null,
    [availableParameters, selectedParameterId],
  );

  // Serie completa para el parámetro actual
  const rangeSeries = useMemo<LabTrendPoint[]>(() => {
    if (!activeParam) return [];
    return getParameterTrendSeries(records, activeParam.id, "all");
  }, [records, activeParam]);

  // Fechas disponibles de los controles para el parámetro actual
  const availableDates = useMemo(() => {
    const unique = new Map<string, string>();
    for (const point of rangeSeries) {
      const isoDay = point.collectedAt.slice(0, 10);
      if (!unique.has(isoDay)) {
        unique.set(isoDay, formatLabDateShort(point.collectedAt));
      }
    }
    return Array.from(unique.entries()).map(([isoDay, label]) => ({
      isoDay,
      label,
    }));
  }, [rangeSeries]);

  const effectiveDateKey =
    selectedDateKey === "all" ||
    availableDates.some((d) => d.isoDay === selectedDateKey)
      ? selectedDateKey
      : "all";

  const recentDates = useMemo(() => availableDates.slice(-5), [availableDates]);

  const olderDates = useMemo(
    () => (availableDates.length > 5 ? availableDates.slice(0, -5) : []),
    [availableDates],
  );

  // Serie final mostrada en el gráfico según filtro de fecha
  const series = useMemo<LabTrendPoint[]>(() => {
    if (effectiveDateKey === "all") return rangeSeries;
    return rangeSeries.filter(
      (point) => point.collectedAt.slice(0, 10) === effectiveDateKey,
    );
  }, [rangeSeries, effectiveDateKey]);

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

    const width = 760;
    const height = 220;
    const padLeft = 50;
    const padRight = 24;
    const padTop = 22;
    const padBottom = 40;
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

  function handleQuickAdd() {
    if (!activeParam) return;
    const trimmed = quickValue.trim();
    if (!trimmed) return;
    const num = Number(trimmed.replace(",", "."));
    if (Number.isNaN(num) || num < 0) return;

    onQuickCreateRecord({
      patientId,
      panelId:
        activeParam.id === "hb" || activeParam.id === "hct"
          ? "hb_control"
          : "quick",
      panelTitle: `Control Rápido ${activeParam.shortName}`,
      collectedAt: quickDate || getCurrentLocalDateTimeInput(),
      source: "manual",
      results: [
        {
          parameterId: activeParam.id,
          value: num,
          unit: activeParam.unit,
          flag: evaluateLabFlag(activeParam.id, num),
        },
      ],
    });
    setQuickValue("");
    setQuickDate(getCurrentLocalDateTimeInput());
    setSelectedDateKey("all");
    setActiveIndex(null);
  }

  if (!activeParam) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" strokeWidth={1.75} />}
          title="Sin datos para graficar tendencias"
          description="Agrega un resultado de laboratorio para visualizar la curva evolutiva del paciente."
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

  return (
    <Card className="overflow-hidden p-3.5 sm:p-4">
      {/* Barra superior del gráfico: Fecha de control */}
      {availableDates.length > 0 ? (
        <div className="border-border flex flex-wrap items-center gap-1.5 border-b pb-3">
          <span className="text-muted-foreground mr-1 inline-flex items-center gap-1 text-xs font-semibold">
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Fecha de control:</span>
          </span>

          <button
            type="button"
            onClick={() => {
              setSelectedDateKey("all");
              setActiveIndex(null);
            }}
            aria-pressed={effectiveDateKey === "all"}
            className={cn(
              "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
              effectiveDateKey === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-muted/60 text-muted-foreground hover:text-foreground",
            )}
          >
            Todas ({rangeSeries.length})
          </button>

          {recentDates.map((d) => {
            const active = effectiveDateKey === d.isoDay;
            return (
              <button
                key={d.isoDay}
                type="button"
                onClick={() => {
                  setSelectedDateKey(active ? "all" : d.isoDay);
                  setActiveIndex(null);
                }}
                aria-pressed={active}
                className={cn(
                  "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-muted/60 text-muted-foreground hover:border-primary-border hover:text-foreground",
                )}
              >
                {d.label}
              </button>
            );
          })}

          {olderDates.length > 0 ? (
            <select
              value={
                olderDates.some((d) => d.isoDay === effectiveDateKey)
                  ? effectiveDateKey
                  : ""
              }
              onChange={(event) => {
                const next = event.target.value;
                setSelectedDateKey(next || "all");
                setActiveIndex(null);
              }}
              aria-label="Seleccionar fecha anterior de control"
              className={cn(
                "focus-visible:ring-primary cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none",
                olderDates.some((d) => d.isoDay === effectiveDateKey)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-muted/60 text-muted-foreground hover:border-primary-border hover:text-foreground",
              )}
            >
              <option value="">Fechas anteriores ({olderDates.length})</option>
              {olderDates.map((d) => (
                <option key={d.isoDay} value={d.isoDay}>
                  {d.label}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      ) : null}

      {/* Cuerpo principal: Gráfica a la izquierda + Agregar rápido vertical a la derecha */}
      <div className="grid grid-cols-1 gap-4 pt-3 lg:grid-cols-[minmax(0,1fr)_235px] lg:items-start">
        <div className="min-w-0">
          {/* Encabezado del parámetro activo + tarjeta de inspección del punto */}
          <div className="flex flex-wrap items-start justify-between gap-2.5 pb-2">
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

          {/* Gráfico SVG interactivo */}
          {chartGeometry ? (
            <div className="relative w-full overflow-x-auto">
              <svg
                key={`${activeParam.id}-${effectiveDateKey}-${series.length}`}
                viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label={`Gráfico de tendencia de ${activeParam.name}`}
                className="h-[210px] w-full min-w-[340px] select-none sm:h-[230px] lg:h-[225px] xl:h-[245px]"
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
                      <circle cx={x} cy={y} r="18" fill="transparent" />

                      {isSelected ? (
                        <circle
                          cx={x}
                          cy={y}
                          r="11"
                          fill={strokeToken}
                          fillOpacity="0.18"
                        />
                      ) : null}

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

              <span className="text-muted-foreground inline-flex items-center gap-1 tabular-nums">
                <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {series.length}{" "}
                  {series.length === 1 ? "medición" : "mediciones"} mostradas
                </span>
              </span>
            </div>
          ) : null}
        </div>

        {/* Panel vertical derecho: Agregar resultado rápido */}
        <div className="border-border bg-muted/40 flex flex-col gap-2.5 rounded-2xl border p-3.5">
          <div className="text-foreground text-xs font-bold tracking-wide uppercase">
            Agregar {activeParam.shortName}
          </div>

          {(() => {
            const trimmed = quickValue.trim();
            const parsed =
              trimmed.length > 0 ? Number(trimmed.replace(",", ".")) : null;
            const isValid =
              parsed !== null && !Number.isNaN(parsed) && parsed >= 0;
            const liveFlag = isValid
              ? evaluateLabFlag(activeParam.id, parsed)
              : null;

            return (
              <>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={quickValue}
                    onChange={(event) => setQuickValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && isValid) {
                        event.preventDefault();
                        handleQuickAdd();
                      }
                    }}
                    placeholder="Valor"
                    aria-label={`Nuevo valor rápido para ${activeParam.name} (${activeParam.unit})`}
                    className={cn(
                      "focus-visible:ring-primary w-full rounded-xl border py-2 pr-14 pl-3 text-sm font-semibold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none",
                      liveFlag === null
                        ? "border-border bg-card text-foreground placeholder:text-muted-foreground"
                        : liveFlag === "normal"
                          ? "border-status-done-border bg-status-done-soft/60 text-status-done"
                          : isCriticalFlag(liveFlag)
                            ? "border-status-alert-border bg-status-alert-soft/70 text-status-alert"
                            : "border-status-pending-border bg-status-pending-soft/70 text-status-pending",
                    )}
                  />
                  <span className="text-muted-foreground pointer-events-none absolute right-3 text-xs font-medium">
                    {activeParam.unit}
                  </span>
                </div>

                <input
                  type="datetime-local"
                  value={quickDate}
                  onChange={(event) => setQuickDate(event.target.value)}
                  aria-label="Fecha y hora del control rápido"
                  className="border-border bg-card text-foreground focus-visible:ring-primary w-full rounded-xl border px-2.5 py-2 text-xs font-medium tabular-nums focus-visible:ring-2 focus-visible:outline-none"
                />

                <Button
                  size="sm"
                  onClick={handleQuickAdd}
                  disabled={!isValid}
                  className="w-full py-2"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Agregar</span>
                </Button>
              </>
            );
          })()}
        </div>
      </div>
    </Card>
  );
}
