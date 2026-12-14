"use client";

import {
  Activity,
  BedDouble,
  CheckCircle2,
  Hourglass,
  LayoutGrid,
  List,
  Printer,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { Input } from "@/components/shared/ui/Input";
import { SingleFootIcon } from "@/components/shared/ui/SingleFootIcon";
import { cn } from "@/lib/cn";
import type { PendingStatusCounts } from "@/lib/workflow";
import type { PendingFilter, PendingStatus, RowDensity } from "@/types/pending";

export type StayFilterTab = "hospitalized" | "discharged" | "diabetic_foot";

export interface PendingFiltersBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  filter: PendingFilter;
  onFilterChange: (value: PendingFilter) => void;
  counts: PendingStatusCounts;
  density: RowDensity;
  onDensityChange: (value: RowDensity) => void;
  stayFilter: StayFilterTab;
  onStayFilterChange: (value: StayFilterTab) => void;
  hospitalizedCount: number;
  dischargedCount: number;
  diabeticFootCount: number;
  availableBedsCount: number;
  onOpenAvailableBeds: () => void;
  onOpenPrintModal: () => void;
  onOpenNewPatient: () => void;
}

const KPI_CARDS: readonly {
  key: PendingStatus;
  label: string;
  cardClass: string;
  activeRingClass: string;
  iconClass: string;
  valueClass: string;
}[] = [
  {
    key: "pending",
    label: "Pendiente",
    cardClass:
      "border-status-pending-border bg-status-pending-soft hover:border-status-pending",
    activeRingClass:
      "ring-2 ring-status-pending ring-offset-2 ring-offset-card",
    iconClass: "text-status-pending",
    valueClass: "text-status-pending",
  },
  {
    key: "in_progress",
    label: "En proceso",
    cardClass:
      "border-status-progress-border bg-status-progress-soft hover:border-status-progress",
    activeRingClass:
      "ring-2 ring-status-progress ring-offset-2 ring-offset-card",
    iconClass: "text-status-progress",
    valueClass: "text-status-progress",
  },
  {
    key: "completed",
    label: "Finalizado",
    cardClass:
      "border-status-done-border bg-status-done-soft hover:border-status-done",
    activeRingClass: "ring-2 ring-status-done ring-offset-2 ring-offset-card",
    iconClass: "text-status-done",
    valueClass: "text-status-done",
  },
];

function renderStatusIcon(
  key: PendingStatus,
  sizeClass = "h-4 w-4 sm:h-5 sm:w-5",
) {
  if (key === "pending") {
    return (
      <Hourglass className={cn(sizeClass, "shrink-0")} strokeWidth={1.85} />
    );
  }
  if (key === "in_progress") {
    return (
      <Activity className={cn(sizeClass, "shrink-0")} strokeWidth={1.85} />
    );
  }
  return (
    <CheckCircle2 className={cn(sizeClass, "shrink-0")} strokeWidth={1.85} />
  );
}

export function PendingFiltersBar({
  query,
  onQueryChange,
  filter,
  onFilterChange,
  counts,
  density,
  onDensityChange,
  stayFilter,
  onStayFilterChange,
  hospitalizedCount,
  dischargedCount,
  diabeticFootCount,
  availableBedsCount,
  onOpenAvailableBeds,
  onOpenPrintModal,
  onOpenNewPatient,
}: PendingFiltersBarProps) {
  function handleToggleCardFilter(status: PendingStatus) {
    onFilterChange(filter === status ? "all" : status);
  }

  return (
    <div className="border-border space-y-3 border-b p-3.5 sm:space-y-3.5 sm:p-5">
      {/* Fila 1: Buscador + Combo Hospitalizados/De Alta + Camas libres + Imprimir + Nuevo */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 sm:left-3.5"
            strokeWidth={1.75}
          />
          <Input
            type="text"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Buscar por HCL, Nombre, Apellido o Cama..."
            aria-label="Buscar paciente por HCL, nombre, apellido o cama"
            className="pr-8 pl-9 sm:pr-9 sm:pl-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Limpiar búsqueda"
              className="text-muted-foreground hover:bg-card hover:text-foreground focus-visible:ring-primary absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-md p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          ) : null}
        </div>

        {stayFilter === "hospitalized" ? (
          <button
            type="button"
            onClick={onOpenAvailableBeds}
            title="Ver camas disponibles"
            aria-label={`Ver ${availableBedsCount} camas disponibles`}
            className="border-status-done-border bg-status-done-soft text-status-done focus-visible:ring-primary inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold tabular-nums transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none sm:py-2.5"
          >
            <BedDouble className="h-4 w-4 shrink-0" strokeWidth={1.85} />
            <span>{availableBedsCount} libres</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onOpenPrintModal}
          title="Exportar / Imprimir reporte PDF"
          aria-label="Exportar o imprimir lista de pacientes en PDF"
          className="border-border bg-muted text-foreground hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:ring-primary inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none sm:py-2.5 sm:text-sm"
        >
          <Printer className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="hidden sm:inline">Imprimir</span>
        </button>

        <Button
          onClick={onOpenNewPatient}
          title="Registrar nuevo paciente"
          className="shrink-0 px-3 py-2 sm:px-4 sm:py-2.5"
        >
          <UserPlus className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="sm:hidden">Nuevo</span>
          <span className="hidden sm:inline">Nuevo Paciente</span>
        </Button>
      </div>

      {/* Fila 2: 3 cuadros interactivos (Pendiente, En proceso, Finalizado) con filtro toggle */}
      <div
        className="grid grid-cols-3 gap-2 sm:gap-3"
        role="group"
        aria-label="Filtrar por estado"
      >
        {KPI_CARDS.map((card) => {
          const isActive = filter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleToggleCardFilter(card.key)}
              title={
                isActive
                  ? `Quitar filtro de ${card.label}`
                  : `Filtrar pacientes en estado ${card.label}`
              }
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all active:scale-[0.98] sm:gap-3.5 sm:px-4 sm:py-3",
                "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                card.cardClass,
                isActive && card.activeRingClass,
              )}
            >
              <span
                className={cn(
                  "bg-card border-border flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border sm:h-10 sm:w-10 sm:rounded-xl",
                  card.iconClass,
                )}
              >
                {renderStatusIcon(card.key)}
              </span>
              <div className="min-w-0 leading-tight">
                <div className="text-foreground truncate text-xs font-semibold">
                  {card.label}
                </div>
                <div
                  className={cn(
                    "text-lg font-bold tabular-nums sm:text-2xl",
                    card.valueClass,
                  )}
                >
                  {counts[card.key]}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Switch de vista en pantallas menores a lg */}
      <div className="flex items-center justify-end lg:hidden">
        <div
          className="border-border bg-muted grid w-full grid-cols-2 items-center gap-1 rounded-xl border p-1 sm:inline-flex sm:w-auto"
          role="group"
          aria-label="Modo de visualización de filas"
        >
          <button
            type="button"
            aria-pressed={density === "states"}
            onClick={() => onDensityChange("states")}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-center text-xs transition-colors",
              density === "states"
                ? "border-border bg-card text-foreground border font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground font-medium",
            )}
          >
            <List className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Ver Lista</span>
          </button>
          <button
            type="button"
            aria-pressed={density === "quick"}
            onClick={() => onDensityChange("quick")}
            className={cn(
              "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-center text-xs transition-colors",
              density === "quick"
                ? "border-border bg-card text-foreground border font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground font-medium",
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Tarjetas</span>
          </button>
        </div>
      </div>
      {/* Fila 3: Selectores de estancia (Hospitalizados / De Alta) y visualización */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div
          className="border-border bg-muted inline-flex shrink-0 items-center gap-1 rounded-xl border p-1"
          role="group"
          aria-label="Filtrar por estado de estancia"
        >
          <button
            type="button"
            aria-pressed={stayFilter === "hospitalized"}
            onClick={() => onStayFilterChange("hospitalized")}
            className={cn(
              "cursor-pointer rounded-lg px-2.5 py-1 text-xs transition-colors",
              stayFilter === "hospitalized"
                ? "border-border bg-card text-foreground border font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground font-medium",
            )}
          >
            Hospitalizados ({hospitalizedCount})
          </button>
          <button
            type="button"
            aria-pressed={stayFilter === "discharged"}
            onClick={() => onStayFilterChange("discharged")}
            className={cn(
              "cursor-pointer rounded-lg px-2.5 py-1 text-xs tabular-nums transition-colors",
              stayFilter === "discharged"
                ? "border-border bg-card text-foreground border font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground font-medium",
            )}
          >
            De Alta ({dischargedCount})
          </button>
          <button
            type="button"
            aria-pressed={stayFilter === "diabetic_foot"}
            onClick={() => onStayFilterChange("diabetic_foot")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs tabular-nums transition-colors",
              stayFilter === "diabetic_foot"
                ? "border-border bg-card text-amber-600 dark:text-amber-400 border font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground font-medium",
            )}
          >
            <SingleFootIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Pie Diabético ({diabeticFootCount})</span>
          </button>
        </div>

        <div
          className="border-border bg-muted hidden shrink-0 items-center gap-1 rounded-xl border p-1 lg:inline-flex"
          role="group"
          aria-label="Modo de visualización de filas"
        >
          <button
            type="button"
            aria-pressed={density === "states"}
            onClick={() => onDensityChange("states")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs transition-colors",
              density === "states"
                ? "border-border bg-card text-foreground border font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground font-medium",
            )}
          >
            <List className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Ver Lista</span>
          </button>
          <button
            type="button"
            aria-pressed={density === "quick"}
            onClick={() => onDensityChange("quick")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs transition-colors",
              density === "quick"
                ? "border-border bg-card text-foreground border font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground font-medium",
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>Tarjetas</span>
          </button>
        </div>
      </div>
    </div>
  );
}
