"use client";

import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { FamilyStatusRow } from "@/components/family-info/FamilyStatusRow";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Input } from "@/components/shared/ui/Input";
import { cn } from "@/lib/cn";
import { matchesPatientQuery } from "@/lib/workflow";
import type { FamilyFilter } from "@/types/family";

const FAMILY_FILTERS: readonly { key: FamilyFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "informed", label: "Informado" },
  { key: "not_informed", label: "No informado" },
  { key: "unregistered", label: "Sin registrar" },
];

export function FamilyInfoView() {
  const { patients, familyRecords, setFamilyStatus, updateFamilyNote } =
    usePendingStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FamilyFilter>("all");

  const counts = useMemo(() => {
    let informed = 0;
    let notInformed = 0;
    let unregistered = 0;

    for (const patient of patients) {
      const status = familyRecords[patient.id]?.status ?? "unregistered";
      if (status === "informed") informed += 1;
      else if (status === "not_informed") notInformed += 1;
      else unregistered += 1;
    }

    return {
      all: patients.length,
      informed,
      not_informed: notInformed,
      unregistered,
    };
  }, [patients, familyRecords]);

  const filteredPatients = useMemo(() => {
    return patients.filter((patient) => {
      if (!matchesPatientQuery(patient, query)) return false;
      const status = familyRecords[patient.id]?.status ?? "unregistered";
      return filter === "all" ? true : status === filter;
    });
  }, [patients, familyRecords, query, filter]);

  return (
    <section aria-label="Control de información familiar" className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filtrar estado"
          >
            <span className="text-muted-foreground mr-1 text-xs font-semibold tracking-wide uppercase">
              Estado:
            </span>
            {FAMILY_FILTERS.map((item) => {
              const selected = filter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(item.key)}
                  className={cn(
                    "cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors",
                    "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label} ({counts[item.key]})
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:max-w-md lg:flex-1">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              strokeWidth={1.75}
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar paciente, DNI o cama..."
              aria-label="Buscar paciente en información familiar"
              className="pl-10"
            />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-border bg-muted text-muted-foreground hidden grid-cols-12 gap-3 border-b px-4 py-2.5 text-xs font-semibold tracking-wide uppercase md:grid">
          <div className="col-span-4">Paciente / DNI</div>
          <div className="col-span-2">Cama</div>
          <div className="col-span-6 text-center">
            Estado de Información Familiar
          </div>
        </div>

        {filteredPatients.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" strokeWidth={1.75} />}
            title="Sin pacientes para este filtro"
            description="Cambia el filtro o el texto de búsqueda para ver otros registros."
          />
        ) : (
          <div className="divide-border divide-y">
            {filteredPatients.map((patient) => (
              <FamilyStatusRow
                key={patient.id}
                patient={patient}
                record={familyRecords[patient.id]}
                onSetStatus={setFamilyStatus}
                onSaveNote={updateFamilyNote}
              />
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
