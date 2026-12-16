"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileUp,
  FlaskConical,
  Plus,
  Save,
  Trash2,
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
  const [customPanelTitle, setCustomPanelTitle] = useState<string>(
    editingRecord?.panelId === "otro" ? editingRecord.panelTitle : "",
  );
  const [customParams, setCustomParams] = useState<
    { id: string; name: string; value: string; unit: string }[]
  >(() =>
    editingRecord?.panelId === "otro" && editingRecord.results.length > 0
      ? editingRecord.results.map((r, idx) => ({
          id: `custom-${idx}-${r.parameterId}`,
          name: r.parameterId,
          value: r.value !== null ? String(r.value) : "",
          unit: r.unit ?? "",
        }))
      : [{ id: "custom-0", name: "", value: "", unit: "" }],
  );
  const [collectedAt, setCollectedAt] = useState<string>(
    editingRecord?.collectedAt ?? getCurrentLocalDateTimeInput(),
  );
  const [notes, setNotes] = useState<string>(editingRecord?.notes ?? "");
  const [rawValues, setRawValues] = useState<Record<string, string>>(() =>
    buildInitialValues(editingRecord),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isCustomPanel = panelId === "otro";
  const selectedPanel = LAB_PANELS_BY_ID[panelId] ?? LAB_PANEL_TEMPLATES[0];

  const panelParameters = useMemo(
    () =>
      isCustomPanel
        ? []
        : selectedPanel.parameterIds
            .map((id) => getLabParameter(id))
            .filter((param) => param !== undefined),
    [isCustomPanel, selectedPanel],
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

    if (isCustomPanel) {
      for (const cp of customParams) {
        const name = cp.name.trim();
        const text = cp.value.trim();
        if (!name && !text) continue;
        if (!name) {
          setErrorMessage("Escribe el nombre del parámetro personalizado.");
          return;
        }
        if (!text) {
          setErrorMessage(`Ingresa el valor para "${name}".`);
          return;
        }
        const normalized = text.replace(",", ".");
        const numeric = Number(normalized);
        if (Number.isNaN(numeric) || numeric < 0) {
          setErrorMessage(
            `El valor ingresado en ${name} no es un número válido.`,
          );
          return;
        }
        measurements.push({
          parameterId: name,
          value: numeric,
          unit: cp.unit.trim(),
          flag: "normal",
        });
      }
    } else {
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
    }

    if (isCustomPanel && !customPanelTitle.trim()) {
      setErrorMessage("Escribe el nombre del examen personalizado.");
      return;
    }

    if (measurements.length === 0 && !(isCustomPanel && notes.trim())) {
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
        panelId: isCustomPanel ? "otro" : selectedPanel.id,
        panelTitle: isCustomPanel ? customPanelTitle.trim() : selectedPanel.name,
        collectedAt,
        source: "manual",
        notes: notes.trim() || undefined,
        results: measurements,
      },
      editingRecord?.id,
    );
    onClose();
  }

  if (!open) return null;

  return (
    <div className="border-border bg-card animate-in fade-in slide-in-from-top-2 rounded-2xl border shadow-sm duration-200">
      <div className="border-border flex items-start justify-between gap-3 border-b px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-base font-bold">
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
          <p className="text-muted-foreground mt-0.5 text-xs">
            {getPatientFullName(patient)} · DNI {patient.dni} · {patient.bedNumber}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Cerrar">
          Cancelar
        </Button>
      </div>
      <div className="p-5">
      <div className="space-y-5">
        {/* Selección de plantilla de panel */}
        <div className="space-y-2">
          <label className="text-foreground block text-xs font-bold tracking-wide uppercase">
            Tipo de examen / plantilla
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {LAB_PANEL_TEMPLATES.map((template) => {
              const selected = !isCustomPanel && template.id === selectedPanel.id;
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
            <button
              type="button"
              onClick={() => {
                setPanelId("otro");
                setErrorMessage(null);
              }}
              aria-pressed={isCustomPanel}
              className={cn(
                "focus-visible:ring-primary cursor-pointer rounded-2xl border p-3 text-left transition-all focus-visible:ring-2 focus-visible:outline-none",
                isCustomPanel
                  ? "border-primary bg-primary-soft ring-primary/20 ring-1"
                  : "border-border bg-card hover:border-primary-border hover:bg-card-hover",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-sm font-bold",
                    isCustomPanel ? "text-primary" : "text-foreground",
                  )}
                >
                  Otro (personalizado)
                </span>
                <Badge variant={isCustomPanel ? "primary" : "neutral"}>
                  Escribir
                </Badge>
              </div>
              <p className="text-muted-foreground mt-1 text-xs leading-snug">
                Escribir nombre de examen personalizado y resultado en notas
              </p>
            </button>
          </div>
          {isCustomPanel && (
            <div className="mt-2 space-y-1">
              <label
                htmlFor="custom-lab-panel-title"
                className="text-foreground block text-xs font-semibold"
              >
                Nombre del examen personalizado
              </label>
              <input
                id="custom-lab-panel-title"
                type="text"
                value={customPanelTitle}
                onChange={(e) => {
                  setCustomPanelTitle(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="Ej. Perfil tiroideo, Ferritina, Dímero D..."
                className="border-border bg-card text-foreground focus-visible:ring-primary w-full rounded-xl border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
              />
            </div>
          )}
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
              Valores del panel —{" "}
              {isCustomPanel
                ? customPanelTitle.trim() || "Otro (personalizado)"
                : selectedPanel.name}
            </span>
            <span className="text-muted-foreground text-xs">
              Puedes llenar solo los valores disponibles
            </span>
          </div>

          {isCustomPanel ? (
            <div className="space-y-2">
              {customParams.map((cp, idx) => (
                <div
                  key={cp.id}
                  className="border-border bg-surface/60 grid grid-cols-1 gap-2 rounded-xl border p-2.5 sm:grid-cols-12 sm:items-center"
                >
                  <Input
                    value={cp.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomParams((prev) =>
                        prev.map((row) =>
                          row.id === cp.id ? { ...row, name: val } : row,
                        ),
                      );
                      setErrorMessage(null);
                    }}
                    placeholder={`Parámetro ${idx + 1} (ej. TSH, Ferritina)`}
                    className="sm:col-span-5"
                  />
                  <Input
                    inputMode="decimal"
                    value={cp.value}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomParams((prev) =>
                        prev.map((row) =>
                          row.id === cp.id ? { ...row, value: val } : row,
                        ),
                      );
                      setErrorMessage(null);
                    }}
                    placeholder="Valor"
                    className="font-semibold tabular-nums sm:col-span-3"
                  />
                  <Input
                    value={cp.unit}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomParams((prev) =>
                        prev.map((row) =>
                          row.id === cp.id ? { ...row, unit: val } : row,
                        ),
                      );
                    }}
                    placeholder="Unidad (ej. ng/mL)"
                    className="sm:col-span-3"
                  />
                  <div className="flex justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() =>
                        setCustomParams((prev) =>
                          prev.length > 1
                            ? prev.filter((row) => row.id !== cp.id)
                            : [{ id: cp.id, name: "", value: "", unit: "" }],
                        )
                      }
                      aria-label="Eliminar parámetro"
                      className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert cursor-pointer rounded-lg p-1.5 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setCustomParams((prev) => [
                    ...prev,
                    {
                      id: `custom-${Date.now()}-${prev.length}`,
                      name: "",
                      value: "",
                      unit: "",
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Agregar parámetro</span>
              </Button>
            </div>
          ) : (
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
                      className="bg-surface pr-16 font-semibold tabular-nums"
                    />
                    <span className="text-muted-foreground pointer-events-none absolute right-3 text-[11px] font-semibold">
                      {param.unit}
                    </span>
                  </div>
                </div>
              );
            })}
            </div>
          )}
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
      </div>
      <div className="border-border bg-muted/20 flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3.5">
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
    </div>
  );
}
