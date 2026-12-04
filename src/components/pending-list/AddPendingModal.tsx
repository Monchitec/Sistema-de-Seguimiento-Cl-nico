"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { getTodayIsoDate } from "@/lib/dates";
import type { Patient } from "@/types/patient";

export interface AddPendingModalProps {
  patient: Patient | null;
  defaultDate: string;
  onClose: () => void;
  onAddPending: (
    patientId: string,
    title: string,
    scheduledDate: string,
  ) => void;
}

export function AddPendingModal({
  patient,
  defaultDate,
  onClose,
  onAddPending,
}: AddPendingModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);

  if (!patient) return null;

  const effectiveDate = date || defaultDate;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!patient) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    onAddPending(patient.id, cleanTitle, effectiveDate || getTodayIsoDate());
    setTitle("");
    onClose();
  }

  return (
    <Modal
      open={Boolean(patient)}
      onClose={onClose}
      size="md"
      title="Agregar Pendiente"
      subtitle={
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="text-foreground font-semibold">
            {patient.firstName} {patient.lastName}
          </span>
          <Badge variant="primary">{patient.bedNumber}</Badge>
          <span className="font-mono tabular-nums">DNI {patient.dni}</span>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="pending-task-title"
            className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
          >
            Pendiente / Estudio
          </label>
          <Input
            id="pending-task-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ej. Tomografía torácica s/c"
            required
          />
        </div>

        <div>
          <label
            htmlFor="pending-task-date"
            className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
          >
            Fecha programada
          </label>
          <Input
            id="pending-task-date"
            type="date"
            value={effectiveDate}
            onChange={(event) => setDate(event.target.value)}
            required
            className="tabular-nums"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" size="sm">
            Guardar pendiente
          </Button>
        </div>
      </form>
    </Modal>
  );
}
