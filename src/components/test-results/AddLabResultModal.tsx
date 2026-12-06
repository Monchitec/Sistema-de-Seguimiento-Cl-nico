"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileUp,
  FlaskConical,
  Save,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { cn } from "@/lib/cn";
import { getPatientFullName } from "@/lib/patient";
import {
  evaluateLabFlag,
  formatReferenceRange,
  getCurrentLocalDateTimeInput,
  getLabFlagLabel,
  isCriticalFlag,
} from "@/lib/labAnalytics";
import {
  getLabParameter,
  LAB_PANEL_TEMPLATES,
  LAB_PANELS_BY_ID,
} from "@/lib/labCatalog";
import type {
  LabMeasurement,
  LabRecord,
  NewLabRecordPayload,
} from "@/types/lab";
import type { Patient } from "@/types/patient";

export interface AddLabResultModalProps {
  open: boolean;
  patient: Patient | null;
  initialPanelId?: string;
  editingRecord?: LabRecord | null;
  onClose: () => void;
  onSave: (payload: NewLabRecordPayload, editingRecordId?: string) => void;
}

function buildInitialValues(
  editingRecord: LabRecord | null | undefined,
): Record<string, string> {
  if (!editingRecord) return {};
  const map: Record<string, string> = {};
  for (const item of editingRecord.results) {
    if (item.value !== null) {
      map[item.parameterId] = String(item.value);
    }
  }
  return map;
}

export function AddLabResultModal({
  open,
  patient,
  initialPanelId = "hemograma",
  editingRecord,
  onClose,
  onSave,
}: AddLabResultModalProps) {
  const [panelId, setPanelId] = useState<string>(
    editingRecord?.panelId ?? initialPanelId,
  );
  const [collectedAt, setCollectedAt] = useState<string>(
    editingRecord?.collectedAt ?? getCurrentLocalDateTimeInput(),
  );
  const [notes, setNotes] = useState<string>(editingRecord?.notes ?? "");
  const [rawValues, setRawValues] = useState<Record<string, string>>(() =>
    buildInitialValues(editingRecord),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedPanel = LAB_PANELS_BY_ID[panelId] ?? LAB_PANEL_TEMPLATES[0];

  const panelParameters = useMemo(
    () =>
      selectedPanel.parameterIds
        .map((id) => getLabParameter(id))
        .filter((param) => param !== undefined),
    [selectedPanel],
  );

  const filledCount = useMemo(() => {
    let count = 0;
    for (const param of panelParameters) {
      const text = rawValues[param.id]?.trim();
      if (!text) continue;
      const numeric = Number(text.replace(",", "."));
      if (!Number.isNaN(numeric)) count += 1;
    }
    return count;
  }, [panelParameters, rawValues]);

  if (!open || !patient) return null;

  function handleChangeValue(paramId: string, nextValue: string) {
    setErrorMessage(null);
    setRawValues((prev) => ({
      ...prev,
      [paramId]: nextValue,
    }));
  }

  function handleSubmit() {
    if (!patient) return;
    const measurements: LabMeasurement[] = [];

    for (const param of panelParameters) {
      const text = rawValues[param.id]?.trim();
      if (!text) continue;
      const normalized = text.replace(",", ".");
      const numeric = Number(normalized);
      if (Number.isNaN(numeric) || numeric < 0) {
        setErrorMessage(
          `El valor ingresado en ${param.name} no es un número válido.`,
        );
        return;
      }
      measurements.push({
        parameterId: param.id,
        value: numeric,
        unit: param.unit,
        flag: evaluateLabFlag(param.id, numeric),
      });
    }

    if (measurements.length === 0) {
      setErrorMessage(
        "Ingresa al menos un resultado numérico antes de guardar el control.",
      );
      return;
    }

    if (!collectedAt) {
      setErrorMessage("Selecciona la fecha y hora de la muestra.");
      return;
    }

    onSave(
      {
        patientId: patient.id,
        panelId: selectedPanel.id,
        panelTitle: selectedPanel.name,
        collectedAt,
        source: "manual",
        notes: notes.trim() || undefined,
        results: measurements,
      },
      editingRecord?.id,
    );
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="3xl"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <FlaskConical
            className="text-primary h-5 w-5 shrink-0"
            strokeWidth={2}
          />
          <span>
            {editingRecord
              ? "Editar resultado de laboratorio"
              : "Registrar resultado de laboratorio"}
          </span>
        </div>
      }
      subtitle={`${getPatientFullName(patient)} · HCL ${patient.dni} · ${patient.bedNumber}`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
            <FileUp className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>
              {filledCount} parámetro{filledCount === 1 ? "" : "s"} listo
              {filledCount === 1 ? "" : "s"} · Importación desde PDF/foto en
              fase próxima
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit}>
              <Save className="h-4 w-4" strokeWidth={2} />
              <span>
                {editingRecord ? "Guardar cambios" : "Guardar resultado"}
              </span>
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Selección de plantilla de panel */}
        <div className="space-y-2">
          <label className="text-foreground block text-xs font-bold tracking-wide uppercase">
            Tipo de examen / plantilla
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {LAB_PANEL_TEMPLATES.map((template) => {
              const selected = template.id === selectedPanel.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => {
                    setPanelId(template.id);
                    setErrorMessage(null);
                  }}
                  aria-pressed={selected}
                  className={cn(
                    "focus-visible:ring-primary cursor-pointer rounded-2xl border p-3 text-left transition-all focus-visible:ring-2 focus-visible:outline-none",
                    selected
                      ? "border-primary bg-primary-soft ring-primary/20 ring-1"
                      : "border-border bg-card hover:border-primary-border hover:bg-card-hover",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "text-sm font-bold",
                        selected ? "text-primary" : "text-foreground",
                      )}
                    >
                      {template.name}
                    </span>
                    <Badge variant={selected ? "primary" : "neutral"}>
                      {template.parameterIds.length} param.
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs leading-snug">
                    {template.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fecha/hora de toma y nota clínica */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="lab-collected-at"
              className="text-foreground block text-xs font-bold tracking-wide uppercase"
            >
              Fecha y hora de muestra
            </label>
            <Input
              id="lab-collected-at"
              type="datetime-local"
              value={collectedAt}
              onChange={(event) => setCollectedAt(event.target.value)}
              className="tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="lab-notes"
              className="text-foreground block text-xs font-bold tracking-wide uppercase"
            >
              Observación clínica (opcional)
            </label>
            <Input
              id="lab-notes"
              type="text"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Ej. Control post-transfusional, ayuno, ingreso..."
            />
          </div>
        </div>

        {/* Campos numéricos con validación de rango en tiempo real */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-foreground text-xs font-bold tracking-wide uppercase">
              Valores del panel — {selectedPanel.name}
            </span>
            <span className="text-muted-foreground text-xs">
              Puedes llenar solo los valores disponibles
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {panelParameters.map((param) => {
              const valueStr = rawValues[param.id] ?? "";
              const trimmed = valueStr.trim();
              const parsed =
                trimmed.length > 0 ? Number(trimmed.replace(",", ".")) : null;
              const isValidNumber =
                parsed !== null && !Number.isNaN(parsed) && parsed >= 0;
              const liveFlag = isValidNumber
                ? evaluateLabFlag(param.id, parsed)
                : null;

              return (
                <div
                  key={param.id}
                  className={cn(
                    "rounded-2xl border p-3 transition-colors",
                    liveFlag === null
                      ? "border-border bg-card"
                      : liveFlag === "normal"
                        ? "border-status-done-border bg-status-done-soft/40"
                        : isCriticalFlag(liveFlag)
                          ? "border-status-alert-border bg-status-alert-soft/50"
                          : "border-status-pending-border bg-status-pending-soft/50",
                  )}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-1.5">
                    <label
                      htmlFor={`lab-param-${param.id}`}
                      className="text-foreground truncate text-xs font-bold"
                    >
                      {param.name}
                    </label>
                    {liveFlag ? (
                      <span
                        className={cn(
                          "animate-step-pop inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                          liveFlag === "normal"
                            ? "bg-status-done-soft text-status-done"
                            : isCriticalFlag(liveFlag)
                              ? "bg-status-alert text-status-alert-foreground"
                              : "bg-status-pending-soft text-status-pending",
                        )}
                      >
                        {liveFlag === "normal" ? (
                          <CheckCircle2
                            className="h-2.5 w-2.5"
                            strokeWidth={2.5}
                          />
                        ) : liveFlag === "high" ||
                          liveFlag === "critical_high" ? (
                          <ArrowUp className="h-2.5 w-2.5" strokeWidth={2.5} />
                        ) : (
                          <ArrowDown
                            className="h-2.5 w-2.5"
                            strokeWidth={2.5}
                          />
                        )}
                        <span>{getLabFlagLabel(liveFlag)}</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="relative flex items-center">
                    <Input
                      id={`lab-param-${param.id}`}
                      type="text"
                      inputMode="decimal"
                      value={valueStr}
                      onChange={(event) =>
                        handleChangeValue(param.id, event.target.value)
                      }
                      placeholder={`${param.refMin} - ${param.refMax}`}
                      className="bg-surface pr-16 font-semibold tabular-nums"
                    />
                    <span className="text-muted-foreground pointer-events-none absolute right-3 text-[11px] font-semibold">
                      {param.unit}
                    </span>
                  </div>

                  <div className="text-muted-foreground mt-1 text-[11px] tabular-nums">
                    Ref: {formatReferenceRange(param)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="border-status-alert-border bg-status-alert-soft text-status-alert flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{errorMessage}</span>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
