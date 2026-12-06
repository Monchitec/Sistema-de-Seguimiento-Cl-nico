"use client";

import { useState } from "react";
import { Check, MessageSquareText, Phone } from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { HospitalBedBadge } from "@/components/shared/ui/HospitalBedBadge";
import { Input } from "@/components/shared/ui/Input";
import { PatientSideBadge } from "@/components/shared/ui/PatientSideBadge";
import { cn } from "@/lib/cn";
import { getPatientFullName } from "@/lib/patient";
import type { FamilyContactRecord, FamilyNotifyStatus } from "@/types/family";
import type { Patient } from "@/types/patient";

export interface FamilyStatusRowProps {
  patient: Patient;
  record?: FamilyContactRecord;
  onSetStatus: (patientId: string, status: FamilyNotifyStatus) => void;
  onSaveNote: (patientId: string, note: string) => void;
}

export function FamilyStatusRow({
  patient,
  record,
  onSetStatus,
  onSaveNote,
}: FamilyStatusRowProps) {
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(record?.note ?? "");

  const status = record?.status ?? "unregistered";
  const isInformed = status === "informed";
  const isNotInformed = status === "not_informed";
  const hasNoteChanges = draftNote.trim() !== (record?.note ?? "").trim();

  function handleSaveNote() {
    onSaveNote(patient.id, draftNote);
    setEditingNote(false);
  }

  return (
    <div className="hover:bg-card-hover space-y-2.5 px-4 py-3 transition-colors">
      <div className="grid grid-cols-1 items-center gap-2.5 md:grid-cols-12 md:gap-3">
        <div className="min-w-0 space-y-0.5 md:col-span-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-foreground truncate text-sm font-semibold">
              {getPatientFullName(patient)}
            </span>
            <span className="border-border bg-muted text-muted-foreground rounded-md border px-2 py-0.5 font-mono text-xs tabular-nums">
              HCL {patient.dni}
            </span>
            {patient.phone ? (
              <span className="border-border bg-muted text-muted-foreground inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs tabular-nums">
                <Phone className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                <span>{patient.phone}</span>
              </span>
            ) : null}
          </div>
          <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs tabular-nums">
            <span>{record?.updatedAt ?? "Sin registro aún"}</span>
            {record?.note ? (
              <>
                <span>·</span>
                <span className="text-foreground truncate">{record.note}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 md:col-span-2">
          <HospitalBedBadge bedNumber={patient.bedNumber} />
          <PatientSideBadge side={patient.side} />
        </div>

        <div className="flex flex-wrap items-center gap-2 md:col-span-6 md:justify-end">
          <button
            type="button"
            aria-pressed={isInformed}
            onClick={() => onSetStatus(patient.id, "informed")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
              "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
              isInformed
                ? "border-status-success-border bg-status-success-soft text-status-success"
                : "border-border bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded border",
                isInformed
                  ? "border-status-success bg-status-success text-status-success-foreground"
                  : "border-border bg-card",
              )}
            >
              {isInformed ? (
                <Check className="h-3 w-3" strokeWidth={2.5} />
              ) : null}
            </span>
            <span>Se informó al familiar</span>
          </button>

          <button
            type="button"
            aria-pressed={isNotInformed}
            onClick={() => onSetStatus(patient.id, "not_informed")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
              "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
              isNotInformed
                ? "border-status-alert-border bg-status-alert-soft text-status-alert"
                : "border-border bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded border",
                isNotInformed
                  ? "border-status-alert bg-status-alert text-status-alert-foreground"
                  : "border-border bg-card",
              )}
            >
              {isNotInformed ? (
                <Check className="h-3 w-3" strokeWidth={2.5} />
              ) : null}
            </span>
            <span>No se informó al familiar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDraftNote(record?.note ?? "");
              setEditingNote((prev) => !prev);
            }}
            aria-label={`Agregar o editar nota familiar de ${getPatientFullName(patient)}`}
            className="border-border bg-muted text-muted-foreground hover:text-foreground focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <MessageSquareText className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Nota</span>
          </button>
        </div>
      </div>

      {editingNote ? (
        <div className="border-border bg-muted flex flex-col gap-2 rounded-xl border p-2.5 sm:flex-row">
          <Input
            type="text"
            value={draftNote}
            onChange={(event) => setDraftNote(event.target.value)}
            placeholder="Ej. Se informó a esposa por teléfono / pendiente en visita..."
            className="bg-card flex-1 text-xs"
          />
          <div className="flex justify-end gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditingNote(false)}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={!hasNoteChanges}
              title={
                !hasNoteChanges ? "Edita la nota para poder guardar" : undefined
              }
              onClick={handleSaveNote}
            >
              Guardar nota
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
