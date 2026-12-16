"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Users } from "lucide-react";
import { PatientAttachmentsModal } from "@/components/pending-list/PatientAttachmentsModal";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { PatientImagingTab } from "@/components/test-results/PatientImagingTab";

export function ImagingStudiesView() {
  const searchParams = useSearchParams();
  const selectedPatientId = searchParams.get("patientId");

  const {
    yearPatients: patients,
    tasks,
    addAttachmentsToPatient,
    removeAttachmentFromPatient,
    removeAttachmentFromTask,
    updateAttachmentNote,
  } = usePendingStore();

  const [imagingModalState, setImagingModalState] = useState<{
    open: boolean;
    initialAttachmentId?: string;
  }>({ open: false });

  const activePatient = useMemo(() => {
    if (!selectedPatientId) return null;
    return patients.find((p) => p.id === selectedPatientId) ?? null;
  }, [patients, selectedPatientId]);

  const activePatientTasks = useMemo(
    () =>
      activePatient
        ? tasks.filter((task) => task.patientId === activePatient.id)
        : [],
    [tasks, activePatient],
  );

  function handleRemoveAttachment(taskId: string | null, attachmentId: string) {
    if (!activePatient) return;
    if (taskId) {
      removeAttachmentFromTask(taskId, attachmentId);
    } else {
      removeAttachmentFromPatient(activePatient.id, attachmentId);
    }
  }

  function handleUpdateAttachmentNote(
    taskId: string | null,
    attachmentId: string,
    note: string,
  ) {
    if (!activePatient) return;
    updateAttachmentNote(activePatient.id, taskId, attachmentId, note);
  }

  if (patients.length === 0) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<Users className="h-7 w-7" strokeWidth={1.75} />}
          title="No hay pacientes registrados"
          description="Registra un paciente en Lista de Pacientes para comenzar a adjuntar y consultar sus imágenes y estudios."
        />
      </Card>
    );
  }

  return (
    <section aria-label="Imágenes y Estudios" className="space-y-4">
      {!activePatient ? (
        <Card className="animate-fade-up p-8 sm:p-12">
          <EmptyState
            icon={<Search className="h-7 w-7" strokeWidth={1.75} />}
            title="Ingresa el nombre o DNI del paciente"
            description="Busca y selecciona un paciente en la barra superior para ver sus radiografías, tomografías, ecografías y documentos PDF."
          />
        </Card>
      ) : (
        <>
          <PatientImagingTab
            key={`img-${activePatient.id}`}
            patient={activePatient}
            tasks={activePatientTasks}
            onOpenAttachmentsModal={(initialAttachmentId) =>
              setImagingModalState({ open: true, initialAttachmentId })
            }
          />

          <PatientAttachmentsModal
            patient={imagingModalState.open ? activePatient : null}
            tasks={activePatientTasks}
            initialAttachmentId={imagingModalState.initialAttachmentId}
            onClose={() => setImagingModalState({ open: false })}
            onAddPatientAttachments={addAttachmentsToPatient}
            onRemoveAttachment={handleRemoveAttachment}
            onUpdateAttachmentNote={handleUpdateAttachmentNote}
          />
        </>
      )}
    </section>
  );
}
