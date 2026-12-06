"use client";

import { Calendar } from "lucide-react";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";

export function AdmissionYearFilter() {
  const {
    admissionYearFilter,
    setAdmissionYearFilter,
    availableAdmissionYears,
  } = usePendingStore();

  return (
    <div className="border-primary-border bg-primary-soft inline-flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-2">
      <Calendar
        className="text-primary h-4 w-4 shrink-0 sm:h-5 sm:w-5"
        strokeWidth={1.75}
      />
      <div className="leading-tight">
        <label
          htmlFor="global-admission-year-filter"
          className="text-muted-foreground block text-[11px] font-medium whitespace-nowrap sm:text-xs"
        >
          Año de Ingreso
        </label>
        <select
          id="global-admission-year-filter"
          value={admissionYearFilter}
          onChange={(event) => setAdmissionYearFilter(event.target.value)}
          aria-label="Filtrar por año de ingreso"
          className="text-foreground focus-visible:ring-primary -ml-0.5 cursor-pointer rounded bg-transparent pr-1 text-sm font-bold tracking-tight tabular-nums focus-visible:ring-2 focus-visible:outline-none sm:text-lg"
        >
          {availableAdmissionYears.map((year) => (
            <option
              key={year}
              value={year}
              className="bg-card text-foreground text-sm font-semibold"
            >
              {year}
            </option>
          ))}
          <option
            value="all"
            className="bg-card text-foreground text-sm font-semibold"
          >
            Todos
          </option>
        </select>
      </div>
    </div>
  );
}
