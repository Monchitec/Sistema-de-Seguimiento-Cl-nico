"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, Phone } from "lucide-react";
import { AttachmentPicker } from "@/components/pending-list/AttachmentPicker";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { persistProcessedAttachments } from "@/lib/attachmentProcessing";
import type { ProcessedAttachment } from "@/lib/attachmentProcessing";
import { getTodayIsoDate } from "@/lib/dates";
import { getPatientFullName } from "@/lib/patient";
import { isSamePendingTitle } from "@/lib/workflow";
import type { Patient } from "@/types/patient";
import type { PendingAttachment } from "@/types/pending";

export interface AddPendingModalProps {
  patient: Patient | null;
  defaultDate: string;
  onClose: () => void;
  onAddPending: (
    patientId: string,
    title: string,
    scheduledDate: string,
    attachments?: PendingAttachment[],
  ) => void;
}

export function AddPendingModal({
  patient,
  defaultDate,
  onClose,
  onAddPending,
}: AddPendingModalProps) {
  const { tasks, hcIngresoRecords } = usePendingStore();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [stagedAttachments, setStagedAttachments] = useState<
    ProcessedAttachment[]
  >([]);
  const [isSaving, setIsSaving] = useState(false);

  if (!patient) return null;

  const effectiveDate = date || defaultDate;
  const cleanTitle = title.trim();

  const existsInPendingList =
    Boolean(cleanTitle) &&
    tasks.some(
      (t) => t.patientId === patient.id && isSamePendingTitle(t.title, cleanTitle),
    );
  const existsInHcWorkPlan =
    Boolean(cleanTitle) &&
    (hcIngresoRecords[patient.id]?.workPlan ?? []).some((w) =>
      isSamePendingTitle(w.description, cleanTitle),
    );

  const duplicateWarning = existsInPendingList
    ? `Ya existe un pendiente con el nombre "${cleanTitle}" en Lista de Pacientes.`
    : existsInHcWorkPlan
      ? `Ya existe "${cleanTitle}" en el Plan de Trabajo de HCL de Ingreso.`
      : "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!patient || isSaving) return;
    if (!cleanTitle || duplicateWarning) return;

    setIsSaving(true);
    try {
      const savedAttachments =
        stagedAttachments.length > 0
          ? await persistProcessedAttachments(stagedAttachments)
          : undefined;
      onAddPending(
        patient.id,
        cleanTitle,
        effectiveDate || getTodayIsoDate(),
        savedAttachments,
      );
      setTitle("");
      setStagedAttachments([]);
      onClose();
    } finally {
      setIsSaving(false);
    }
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
            {getPatientFullName(patient)}
          </span>
          <Badge variant="primary">{patient.bedNumber}</Badge>
          <span className="font-mono tabular-nums">HCL {patient.dni}</span>
          {patient.phone ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Phone className="h-3 w-3 shrink-0" strokeWidth={1.75} />
              <span>{patient.phone}</span>
            </span>
          ) : null}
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
          {duplicateWarning ? (
            <div
              role="alert"
              className="mt-2 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>{duplicateWarning}</span>
            </div>
          ) : null}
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

        <div>
          <span className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase">
            Imágenes / PDF (opcional)
          </span>
          <AttachmentPicker
            items={stagedAttachments}
            onChange={setStagedAttachments}
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isSaving || Boolean(duplicateWarning)}
          >
            {isSaving ? "Guardando..." : "Guardar pendiente"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
