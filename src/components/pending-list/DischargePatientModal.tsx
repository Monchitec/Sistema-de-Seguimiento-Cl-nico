"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { getTodayIsoDate } from "@/lib/dates";
import { getPatientFullName } from "@/lib/patient";
import type { Patient } from "@/types/patient";

export interface DischargePatientModalProps {
  patient: Patient | null;
  onClose: () => void;
  onConfirmDischarge: (patientId: string, dischargeDate: string) => void;
}

export function DischargePatientModal({
  patient,
  onClose,
  onConfirmDischarge,
}: DischargePatientModalProps) {
  const [dischargeDate, setDischargeDate] = useState(getTodayIsoDate);

  if (!patient) return null;

  const fullName = getPatientFullName(patient);

  return (
    <Modal
      open={Boolean(patient)}
      onClose={onClose}
      size="md"
      title={
        <div className="flex items-center gap-2">
          <LogOut
            className="text-primary h-4 w-4 shrink-0"
            strokeWidth={1.85}
          />
          <span>Dar de Alta al Paciente</span>
        </div>
      }
      subtitle="Al confirmar, su cama quedará libre inmediatamente y la fecha de alta se sincronizará con Epicrisis."
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={() => {
              onConfirmDischarge(patient.id, dischargeDate);
              onClose();
            }}
          >
            Confirmar alta
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="border-border bg-muted/60 rounded-xl border p-3 text-xs">
          <div className="text-foreground font-bold">{fullName}</div>
          <div className="text-muted-foreground mt-0.5 tabular-nums">
            HCL {patient.dni} · {patient.bedNumber}
            {patient.side ? ` · Lado ${patient.side}` : ""}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="discharge-date-input"
            className="text-foreground block text-xs font-semibold"
          >
            Fecha de Alta
          </label>
          <Input
            id="discharge-date-input"
            type="date"
            value={dischargeDate}
            onChange={(event) => setDischargeDate(event.target.value)}
            required
            className="tabular-nums"
          />
        </div>
      </div>
    </Modal>
  );
}
