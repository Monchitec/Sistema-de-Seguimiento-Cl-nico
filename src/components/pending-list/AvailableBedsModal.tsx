"use client";

import { useEffect, useRef, useState } from "react";
import { BedDouble, Eye, User, UserPlus, X } from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Modal } from "@/components/shared/ui/Modal";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import { getPatientFullName } from "@/lib/patient";
import type { HospitalBed, Patient, PatientSide } from "@/types/patient";

export interface AvailableBedsModalProps {
  open: boolean;
  allBeds: HospitalBed[];
  hospitalizedPatients: Patient[];
  activeSideFilter?: PatientSide;
  onClose: () => void;
  onSelectBedForNewPatient: (bed: HospitalBed) => void;
}

export function AvailableBedsModal({
  open,
  allBeds,
  hospitalizedPatients,
  activeSideFilter,
  onClose,
  onSelectBedForNewPatient,
}: AvailableBedsModalProps) {
  const [selectedOccupied, setSelectedOccupied] = useState<{
    bed: HospitalBed;
    patient: Patient;
    top?: number;
    bottom?: number;
    left: number;
  } | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedOccupied) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setSelectedOccupied(null);
      }
    }
    function handleScroll() {
      setSelectedOccupied(null);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [selectedOccupied]);

  const groups: readonly { side: PatientSide; title: string }[] =
    activeSideFilter === "A"
      ? [{ side: "A", title: "Lado A" }]
      : activeSideFilter === "Z"
        ? [{ side: "Z", title: "Lado Z" }]
        : [
            { side: "A", title: "Lado A" },
            { side: "Z", title: "Lado Z" },
          ];

  function findOccupyingPatient(bed: HospitalBed): Patient | undefined {
    const cleanTarget = bed.label
      .replace(/^Cama\s+/i, "")
      .trim()
      .toLowerCase();
    return hospitalizedPatients.find(
      (patient) =>
        patient.bedNumber
          .replace(/^Cama\s+/i, "")
          .trim()
          .toLowerCase() === cleanTarget,
    );
  }

  const filteredBeds = activeSideFilter
    ? allBeds.filter((b) => b.side === activeSideFilter)
    : allBeds;

  const freeCount = filteredBeds.filter((b) => !findOccupyingPatient(b)).length;
  const occupiedCount = filteredBeds.length - freeCount;

  return (
    <Modal
      open={open}
      onClose={() => {
        setSelectedOccupied(null);
        onClose();
      }}
      size="lg"
      title={
        <div className="flex items-center gap-2">
          <BedDouble
            className="text-primary h-4 w-4 shrink-0"
            strokeWidth={1.85}
          />
          <span>
            Mapa de Camas
            {activeSideFilter ? ` · Lado ${activeSideFilter}` : ""}
          </span>
        </div>
      }
      subtitle="Haz clic en una cama libre para asignar un paciente, o en una cama ocupada (rojo) para ver quién la ocupa."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span className="text-status-done font-semibold">
              {freeCount} libres
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="text-status-alert font-semibold">
              {occupiedCount} ocupadas
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedOccupied(null);
              onClose();
            }}
          >
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {groups.map((group) => {
          const items = filteredBeds.filter((b) => b.side === group.side);
          const groupFree = items.filter(
            (b) => !findOccupyingPatient(b),
          ).length;
          return (
            <div
              key={group.side}
              className="border-border bg-muted/40 space-y-2.5 rounded-2xl border p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-foreground text-xs font-bold tracking-wide uppercase">
                  {group.title}
                </h3>
                <Badge variant="done" className="tabular-nums">
                  {groupFree} {groupFree === 1 ? "libre" : "libres"}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {items.map((bed) => {
                  const occupant = findOccupyingPatient(bed);
                  const rawCode = bed.label.replace(/^Cama\s+/i, "");
                  const shortCode = /^(671|673|675|677|663|665|667|669)$/.test(
                    rawCode,
                  )
                    ? `${rawCode}-I`
                    : rawCode;

                  if (occupant) {
                    const isSelected = selectedOccupied?.bed.id === bed.id;

                    return (
                      <button
                        key={bed.id}
                        type="button"
                        onClick={(event) => {
                          if (isSelected) {
                            setSelectedOccupied(null);
                            return;
                          }
                          const rect =
                            event.currentTarget.getBoundingClientRect();
                          const popoverWidth = 240;
                          const clampedLeft = Math.max(
                            16,
                            Math.min(
                              rect.left + rect.width / 2 - popoverWidth / 2,
                              window.innerWidth - popoverWidth - 16,
                            ),
                          );
                          const openAbove = rect.top > 170;
                          setSelectedOccupied({
                            bed,
                            patient: occupant,
                            left: clampedLeft,
                            top: openAbove ? undefined : rect.bottom + 8,
                            bottom: openAbove
                              ? window.innerHeight - rect.top + 8
                              : undefined,
                          });
                        }}
                        title={`Ocupada por ${getPatientFullName(occupant)}`}
                        className={cn(
                          "border-status-alert-border bg-status-alert-soft text-status-alert focus-visible:ring-primary flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-all focus-visible:ring-2 focus-visible:outline-none",
                          isSelected && "ring-status-alert ring-2",
                        )}
                      >
                        <span className="text-xs font-bold tabular-nums">
                          {shortCode}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold">
                          <Eye className="h-2.5 w-2.5" strokeWidth={2} />
                          <span>Ocupada</span>
                        </span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={bed.id}
                      type="button"
                      onClick={() => onSelectBedForNewPatient(bed)}
                      className="border-border bg-card hover:border-primary-border hover:bg-primary-soft hover:text-primary focus-visible:ring-primary group flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                      <span className="text-foreground group-hover:text-primary text-xs font-bold tabular-nums">
                        {shortCode}
                      </span>
                      <span className="text-muted-foreground group-hover:text-primary inline-flex items-center gap-0.5 text-[10px] font-medium">
                        <UserPlus className="h-2.5 w-2.5" strokeWidth={2} />
                        <span>Asignar</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {selectedOccupied ? (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={`Detalle de ${selectedOccupied.bed.label}`}
          style={{
            left: selectedOccupied.left,
            top: selectedOccupied.top,
            bottom: selectedOccupied.bottom,
          }}
          className="border-primary bg-surface animate-fade-up fixed z-[60] w-60 rounded-2xl border border-t-4 p-3.5 text-left shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="bg-status-alert-soft text-status-alert flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">
                <User className="h-3.5 w-3.5" strokeWidth={2} />
              </div>
              <span className="text-muted-foreground text-[11px] font-semibold uppercase">
                {selectedOccupied.bed.label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedOccupied(null)}
              aria-label="Cerrar detalle de cama"
              className="text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer rounded-lg p-1"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="mt-2 space-y-0.5">
            <div className="text-foreground text-sm leading-snug font-bold">
              {getPatientFullName(selectedOccupied.patient)}
            </div>
            <div className="text-muted-foreground text-xs tabular-nums">
              HCL {selectedOccupied.patient.dni}
              {selectedOccupied.patient.admissionDate
                ? ` · Ingreso: ${formatDateDMY(selectedOccupied.patient.admissionDate)}`
                : ""}
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
