"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  FlaskConical,
  Plus,
  Search,
  Table2,
  TrendingUp,
  X,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Input } from "@/components/shared/ui/Input";
import { LabMatrixTable } from "@/components/test-results/LabMatrixTable";
import { LabTrendChart } from "@/components/test-results/LabTrendChart";
import { cn } from "@/lib/cn";
import {
  formatLabValue,
  formatReferenceRange,
  getParameterTrendSeries,
  getPatientAvailableParameters,
  isCriticalFlag,
} from "@/lib/labAnalytics";
import { normalizeSearchText } from "@/lib/workflow";
import type { LabFlag, LabRecord, NewLabRecordPayload } from "@/types/lab";

type LabSubView = "matrix" | "trends";

export interface LabPanelViewProps {
  patientId: string;
  records: readonly LabRecord[];
  onOpenNewResult: (presetPanelId?: string) => void;
  onQuickCreateRecord: (payload: NewLabRecordPayload) => void;
  onEditRecord: (record: LabRecord) => void;
  onDeleteRecord: (recordId: string) => void;
}

function getFlagBadgeVariant(flag: LabFlag): "done" | "pending" | "alert" {
  if (flag === "normal") return "done";
  if (isCriticalFlag(flag)) return "alert";
  return "pending";
}

export function LabPanelView({
  patientId,
  records,
  onOpenNewResult,
  onQuickCreateRecord,
  onEditRecord,
  onDeleteRecord,
}: LabPanelViewProps) {
  const [subView, setSubView] = useState<LabSubView>("matrix");
  const [selectedParamId, setSelectedParamId] = useState<string>("hb");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSearchOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isSearchOpen]);

  const availableParameters = useMemo(
    () => getPatientAvailableParameters(records),
    [records],
  );

  const matchingParameters = useMemo(() => {
    const normalized = normalizeSearchText(searchQuery);
    const list = !normalized
      ? [...availableParameters]
      : availableParameters.filter((param) => {
          const searchable = normalizeSearchText(
            `${param.name} ${param.shortName} ${param.aliases.join(" ")}`,
          );
          return searchable.includes(normalized);
        });
    return list.sort((a, b) =>
      a.name.localeCompare(b.name, "es", { sensitivity: "base" }),
    );
  }, [availableParameters, searchQuery]);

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
          description="Agrega el primer resultado de laboratorio para habilitar la sábana evolutiva y las tendencias interactivas."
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
    setSelectedParamId(parameterId);
    setSubView("trends");
    setIsSearchOpen(false);
  }

  function handlePickParameter(paramId: string) {
    setSelectedParamId(paramId);
    setSearchQuery("");
    setIsSearchOpen(false);
  }

  function handleSearchChange(nextQuery: string) {
    setSearchQuery(nextQuery);
    if (subView === "trends") {
      setIsSearchOpen(true);
      const normalized = normalizeSearchText(nextQuery);
      if (!normalized) return;
      const firstMatch = availableParameters.find((param) =>
        normalizeSearchText(
          `${param.name} ${param.shortName} ${param.aliases.join(" ")}`,
        ).includes(normalized),
      );
      if (firstMatch && firstMatch.id !== effectiveParamId) {
        setSelectedParamId(firstMatch.id);
      }
    }
  }

  return (
    <div className="space-y-4">
      {/* Barra superior: Tendencias | Sábana Evolutiva + Buscador dinámico + Agregar Nuevo Resultado */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
          <div
            className="border-border bg-surface inline-flex shrink-0 flex-wrap items-center gap-1 rounded-2xl border p-1 shadow-xs"
            role="tablist"
            aria-label="Vistas de laboratorio"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subView === "matrix"}
              onClick={() => {
                setSubView("matrix");
                setIsSearchOpen(false);
              }}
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

            <button
              type="button"
              role="tab"
              aria-selected={subView === "trends"}
              onClick={() => {
                setSubView("trends");
                setIsSearchOpen(false);
              }}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                subView === "trends"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <TrendingUp className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Tendencias</span>
            </button>
          </div>

          {/* Buscador dinámico contextual (Tendencias o Sábana Evolutiva) */}
          <div
            ref={searchBoxRef}
            className="relative min-w-[220px] flex-1 sm:max-w-sm"
          >
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
              strokeWidth={1.75}
            />
            <Input
              type="text"
              value={searchQuery}
              onFocus={() => {
                if (subView === "trends") setIsSearchOpen(true);
              }}
              onChange={(event) => handleSearchChange(event.target.value)}
              onKeyDown={(event) => {
                if (
                  subView === "trends" &&
                  event.key === "Enter" &&
                  matchingParameters.length > 0
                ) {
                  event.preventDefault();
                  handlePickParameter(matchingParameters[0].id);
                } else if (event.key === "Escape") {
                  setIsSearchOpen(false);
                }
              }}
              placeholder="Buscar examen (Hemoglobina, Glucosa, PCR)..."
              aria-label="Buscar o filtrar examen de laboratorio"
              aria-expanded={subView === "trends" ? isSearchOpen : undefined}
              role={subView === "trends" ? "combobox" : undefined}
              aria-controls={
                subView === "trends" ? "lab-parameter-listbox" : undefined
              }
              className="bg-surface py-2 pr-8 pl-9 text-xs sm:text-sm"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  if (subView === "trends") setIsSearchOpen(true);
                }}
                aria-label="Limpiar búsqueda de examen"
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer p-1"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            ) : null}

            {subView === "trends" && isSearchOpen ? (
              <div
                id="lab-parameter-listbox"
                role="listbox"
                className="border-border bg-surface animate-fade-up absolute right-0 left-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border p-1.5 shadow-xl"
              >
                {matchingParameters.length === 0 ? (
                  <div className="text-muted-foreground px-3 py-3 text-center text-xs">
                    No se encontraron resultados para &ldquo;{searchQuery}
                    &rdquo;.
                  </div>
                ) : (
                  matchingParameters.map((param) => {
                    const selected = param.id === effectiveParamId;
                    const paramSeries = getParameterTrendSeries(
                      records,
                      param.id,
                      "all",
                    );
                    const latest = paramSeries.at(-1);

                    return (
                      <button
                        key={param.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handlePickParameter(param.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors",
                          selected
                            ? "bg-primary-soft text-primary font-semibold"
                            : "hover:bg-muted text-foreground",
                        )}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">
                            {param.name}
                          </div>
                          <div className="text-muted-foreground text-[11px] tabular-nums">
                            Ref: {formatReferenceRange(param)} ·{" "}
                            {paramSeries.length}{" "}
                            {paramSeries.length === 1 ? "toma" : "tomas"}
                          </div>
                        </div>
                        {latest ? (
                          <Badge
                            variant={getFlagBadgeVariant(latest.flag)}
                            className="shrink-0 tabular-nums"
                          >
                            {formatLabValue(latest.value, param.decimals)}{" "}
                            {param.unit}
                          </Badge>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            ) : null}
          </div>
        </div>

        <Button onClick={() => onOpenNewResult("hemograma")}>
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span>Agregar Nuevo Resultado</span>
        </Button>
      </div>

      {/* Vista activa */}
      {subView === "matrix" ? (
        <div key="matrix" className="animate-fade-up">
          <LabMatrixTable
            patientId={patientId}
            records={records}
            searchQuery={searchQuery}
            onInspectParameterTrend={handleInspectTrend}
            onQuickCreateRecord={onQuickCreateRecord}
            onEditRecord={onEditRecord}
            onDeleteRecord={onDeleteRecord}
          />
        </div>
      ) : (
        <div key="trends" className="animate-fade-up">
          <LabTrendChart
            patientId={patientId}
            records={records}
            availableParameters={availableParameters}
            selectedParameterId={effectiveParamId}
            onQuickCreateRecord={onQuickCreateRecord}
            onOpenNewResult={onOpenNewResult}
          />
        </div>
      )}
    </div>
  );
}
