"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Users } from "lucide-react";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { AddLabResultModal } from "@/components/test-results/AddLabResultModal";
import { LabPanelView } from "@/components/test-results/LabPanelView";
import { getPatientLabRecords } from "@/lib/labAnalytics";
import type { LabRecord, NewLabRecordPayload } from "@/types/lab";

export function TestResultsView() {
  const searchParams = useSearchParams();
  const selectedPatientId = searchParams.get("patientId");

  const {
    yearPatients: patients,
    labRecords,
    addLabRecord,
    updateLabRecord,
    deleteLabRecord,
  } = usePendingStore();

  const [labModalState, setLabModalState] = useState<{
    open: boolean;
    presetPanelId: string;
    editingRecord: LabRecord | null;
    nonce: number;
  }>({
    open: false,
    presetPanelId: "hemograma",
    editingRecord: null,
    nonce: 0,
  });

  const activePatient = useMemo(() => {
    if (!selectedPatientId) return null;
    return patients.find((p) => p.id === selectedPatientId) ?? null;
  }, [patients, selectedPatientId]);

  const activePatientLabRecords = useMemo(
    () =>
      activePatient ? getPatientLabRecords(labRecords, activePatient.id) : [],
    [labRecords, activePatient],
  );

  function handleOpenNewResult(presetPanelId = "hemograma") {
    setLabModalState((prev) => ({
      open: true,
      presetPanelId,
      editingRecord: null,
      nonce: prev.nonce + 1,
    }));
  }

  function handleEditRecord(record: LabRecord) {
    setLabModalState((prev) => ({
      open: true,
      presetPanelId: record.panelId,
      editingRecord: record,
      nonce: prev.nonce + 1,
    }));
  }

  function handleSaveLabRecord(
    payload: NewLabRecordPayload,
    editingRecordId?: string,
  ) {
    if (editingRecordId) {
      const { patientId: _ignored, ...rest } = payload;
      void _ignored;
      updateLabRecord(editingRecordId, rest);
    } else {
      addLabRecord(payload);
    }
  }

  if (patients.length === 0) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={<Users className="h-7 w-7" strokeWidth={1.75} />}
          title="No hay pacientes registrados"
          description="Registra un paciente en Lista de Pacientes para comenzar a cargar sus resultados de laboratorio y tendencias."
        />
      </Card>
    );
  }

  return (
    <section aria-label="Laboratorio" className="space-y-4">
      {!activePatient ? (
        <Card className="animate-fade-up p-8 sm:p-12">
          <EmptyState
            icon={<Search className="h-7 w-7" strokeWidth={1.75} />}
            title="Ingresa el nombre o DNI del paciente"
            description="Busca y selecciona un paciente en la barra superior para visualizar sus resultados de laboratorio, sábana evolutiva y gráficos de tendencias."
          />
        </Card>
      ) : (
        <>
          {!labModalState.open ? (
            <LabPanelView
              key={`lab-${activePatient.id}`}
              patientId={activePatient.id}
              records={activePatientLabRecords}
              onOpenNewResult={handleOpenNewResult}
              onQuickCreateRecord={addLabRecord}
              onEditRecord={handleEditRecord}
              onDeleteRecord={deleteLabRecord}
            />
          ) : null}

          <AddLabResultModal
            key={`${activePatient.id}-${labModalState.nonce}`}
            open={labModalState.open}
            patient={activePatient}
            initialPanelId={labModalState.presetPanelId}
            editingRecord={labModalState.editingRecord}
            onClose={() =>
              setLabModalState((prev) => ({ ...prev, open: false }))
            }
            onSave={handleSaveLabRecord}
          />
        </>
      )}
    </section>
  );
}
