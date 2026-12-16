"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ClipboardCheck,
  FileImage,
  FlaskConical,
  ImagePlus,
  Pill,
  Plus,
  Send,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { SuggestInput } from "@/components/shared/ui/SuggestInput";
import { Button } from "@/components/shared/ui/Button";
import { ConfirmDeleteModal } from "@/components/shared/ui/ConfirmDeleteModal";
import { Modal } from "@/components/shared/ui/Modal";
import { cn } from "@/lib/cn";
import { getAttachmentBlob } from "@/lib/attachmentStorage";
import { formatDateDMY, getTodayIsoDate } from "@/lib/dates";
import { isSamePendingTitle } from "@/lib/workflow";
import {
  formatLabRecordForEpicrisis,
  type LatestPatientLabOption,
} from "@/lib/epicrisisLabs";
import {
  HC_IMAGE_MODALITY_OPTIONS,
  HC_LAB_CATEGORY_OPTIONS,
  type HcIngresoRecord,
} from "@/types/hcIngreso";
import type { LabRecord } from "@/types/lab";
import type { Patient } from "@/types/patient";
import type { PendingAttachment, PendingTask } from "@/types/pending";

export interface HcAuxiliaryAndPlanSectionProps {
  patient: Patient | null;
  record: HcIngresoRecord;
  labRecords: LabRecord[];
  latestLabOptions: LatestPatientLabOption[];
  patientTasks: PendingTask[];
  onChange: (updater: (prev: HcIngresoRecord) => HcIngresoRecord) => void;
  onAddPendingToPatient: (
    patientId: string,
    title: string,
    scheduledDate: string,
  ) => void;
}

const INPUT_CLASS =
  "border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-ring w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none";

const LINE_INPUT_CLASS =
  "border-border text-foreground placeholder:text-muted-foreground/60 focus-visible:border-primary w-full border-0 border-b bg-transparent px-1.5 py-1 text-sm font-medium transition-colors focus-visible:outline-none";

function mapLabPanelToCategory(panelId: string, panelTitle: string): string {
  const lower = `${panelId} ${panelTitle}`.toLowerCase();
  if (lower.includes("hemograma") || lower.includes("hb")) return "HEMOGRAMA";
  if (lower.includes("hepát") || lower.includes("hepat"))
    return "PERFIL HEPÁTICO";
  if (lower.includes("coag")) return "PERFIL COAGULACIÓN";
  if (lower.includes("renal")) return "PERFIL RENAL";
  if (lower.includes("electrol")) return "ELECTROLITOS";
  if (lower.includes("bioqu")) return "BIOQUÍMICO";
  if (lower.includes("orina")) return "ANÁLISIS DE ORINA";
  if (lower.includes("urocult")) return "UROCULTIVO";
  return panelTitle.toUpperCase() || "OTRO";
}

function guessImageModality(name: string): string {
  const lower = name.toLowerCase();
  if (
    lower.includes("tac") ||
    lower.includes("tem") ||
    lower.includes("tomo")
  ) {
    return "TAC / TEM";
  }
  if (lower.includes("doppler")) return "ECO DOPPLER";
  if (lower.includes("eco")) return "ECOGRAFÍA";
  if (lower.includes("rx") || lower.includes("radio")) {
    return "RADIOGRAFÍA (RX)";
  }
  if (lower.includes("rmn") || lower.includes("reson")) {
    return "RESONANCIA (RMN)";
  }
  if (lower.includes("endo")) return "ENDOSCOPÍA";
  if (lower.includes("ekg") || lower.includes("ecg")) return "EKG";
  return "OTRO";
}

export function HcAuxiliaryAndPlanSection({
  patient,
  record,
  labRecords,
  latestLabOptions,
  patientTasks,
  onChange,
  onAddPendingToPatient,
}: HcAuxiliaryAndPlanSectionProps) {
  const [selectedLabId, setSelectedLabId] = useState("");
  const [selectedImageId, setSelectedImageId] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{
    type: "lab" | "image" | "diagnosis" | "workPlan" | "treatment";
    id: string;
    label: string;
  } | null>(null);

  const patientLabRecords = useMemo(() => {
    if (!patient) return [];
    return labRecords
      .filter((item) => item.patientId === patient.id)
      .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));
  }, [labRecords, patient]);

  const patientAttachments = useMemo(() => {
    if (!patient) return [];
    const collected: {
      attachment: PendingAttachment;
      sourceLabel: string;
    }[] = [];
    for (const att of patient.attachments ?? []) {
      collected.push({ attachment: att, sourceLabel: "Paciente" });
    }
    for (const task of patientTasks) {
      for (const att of task.attachments ?? []) {
        collected.push({ attachment: att, sourceLabel: task.title });
      }
    }
    return collected;
  }, [patient, patientTasks]);

  const [createdPendingBanner, setCreatedPendingBanner] = useState<string | null>(
    null,
  );

  function notify(msg: string) {
    setFeedbackMessage(msg);
  }

  // --- Laboratorios ---
  function handleAddEmptyLab() {
    onChange((prev) => ({
      ...prev,
      auxiliaryLabs: [
        ...prev.auxiliaryLabs,
        {
          id: `hc-lab-${Date.now()}-${prev.auxiliaryLabs.length}`,
          date: getTodayIsoDate(),
          category: "HEMOGRAMA",
          result: "",
        },
      ],
    }));
  }

  function handleImportSingleLab(recordId: string) {
    setSelectedLabId(recordId);
    const chosen = patientLabRecords.find((item) => item.id === recordId);
    if (!chosen) return;

    const fullLine = formatLabRecordForEpicrisis(chosen);
    const colonIdx = fullLine.indexOf(":");
    const resultBody =
      colonIdx >= 0 ? fullLine.slice(colonIdx + 1).trim() : fullLine;

    onChange((prev) => ({
      ...prev,
      auxiliaryLabs: [
        ...prev.auxiliaryLabs,
        {
          id: `hc-lab-${Date.now()}-${prev.auxiliaryLabs.length}`,
          date: chosen.collectedAt.slice(0, 10),
          category: mapLabPanelToCategory(chosen.panelId, chosen.panelTitle),
          result: resultBody,
        },
      ],
    }));
    setSelectedLabId("");
    notify(`Laboratorio importado: ${chosen.panelTitle}`);
  }

  function handleImportAllLatestLabs() {
    if (latestLabOptions.length === 0) return;
    onChange((prev) => {
      const additions = latestLabOptions.map((opt, idx) => {
        const colonIdx = opt.summaryLine.indexOf(":");
        const resultBody =
          colonIdx >= 0
            ? opt.summaryLine.slice(colonIdx + 1).trim()
            : opt.summaryLine;
        return {
          id: `hc-lab-${Date.now()}-${idx}`,
          date: opt.collectedAt.slice(0, 10),
          category: mapLabPanelToCategory(opt.panelId, opt.panelTitle),
          result: resultBody,
        };
      });
      return {
        ...prev,
        auxiliaryLabs: [...prev.auxiliaryLabs, ...additions],
      };
    });
    notify(
      `Se importaron ${latestLabOptions.length} perfiles de última fecha.`,
    );
  }

  function handleUpdateLab(
    id: string,
    field: "date" | "category" | "result",
    value: string,
  ) {
    onChange((prev) => ({
      ...prev,
      auxiliaryLabs: prev.auxiliaryLabs.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function handleRemoveLab(id: string) {
    onChange((prev) => ({
      ...prev,
      auxiliaryLabs: prev.auxiliaryLabs.filter((item) => item.id !== id),
    }));
  }

  // --- Imágenes ---
  function handleAddEmptyImage() {
    onChange((prev) => ({
      ...prev,
      auxiliaryImages: [
        ...prev.auxiliaryImages,
        {
          id: `hc-img-${Date.now()}-${prev.auxiliaryImages.length}`,
          date: getTodayIsoDate(),
          modality: "ECOGRAFÍA",
          findings: "",
        },
      ],
    }));
  }

  async function handleImportAttachment(attachmentId: string) {
    setSelectedImageId(attachmentId);
    const match = patientAttachments.find(
      (item) => item.attachment.id === attachmentId,
    );
    if (!match) return;
    const { attachment, sourceLabel } = match;
    const findingsText = attachment.reportNote?.trim()
      ? `${sourceLabel !== "Paciente" ? `${sourceLabel} — ` : ""}${attachment.reportNote.trim()}`
      : `${sourceLabel !== "Paciente" ? `${sourceLabel} — ` : ""}${attachment.name}`;

    let imageDataUrl = "";
    try {
      let blob: Blob | null = await getAttachmentBlob(attachment.id);
      if (!blob && attachment.staticUrl) {
        const res = await fetch(attachment.staticUrl);
        if (res.ok) {
          blob = await res.blob();
        }
      }
      if (
        blob &&
        (blob.type.startsWith("image/") || attachment.kind === "image")
      ) {
        imageDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(typeof reader.result === "string" ? reader.result : "");
          reader.onerror = () => resolve("");
          reader.readAsDataURL(blob!);
        });
      }
    } catch {
      // Ignore blob read errors
    }

    onChange((prev) => ({
      ...prev,
      auxiliaryImages: [
        ...prev.auxiliaryImages,
        {
          id: `hc-img-${Date.now()}-${prev.auxiliaryImages.length}`,
          date: attachment.createdAt.slice(0, 10),
          modality: guessImageModality(`${sourceLabel} ${attachment.name}`),
          findings: findingsText,
          imageDataUrl: imageDataUrl || undefined,
          imageName: imageDataUrl ? attachment.name : undefined,
        },
      ],
    }));
    setSelectedImageId("");
    notify(`Estudio de imagen importado: ${attachment.name}`);
  }

  function handleUpdateImage(
    id: string,
    field: "date" | "modality" | "findings" | "imageDataUrl" | "imageName",
    value: string,
  ) {
    onChange((prev) => ({
      ...prev,
      auxiliaryImages: prev.auxiliaryImages.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function handleRemoveImage(id: string) {
    onChange((prev) => ({
      ...prev,
      auxiliaryImages: prev.auxiliaryImages.filter((item) => item.id !== id),
    }));
  }

  function handleUploadImageFile(id: string, file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      onChange((prev) => ({
        ...prev,
        auxiliaryImages: prev.auxiliaryImages.map((item) =>
          item.id === id
            ? { ...item, imageDataUrl: result, imageName: file.name }
            : item,
        ),
      }));
    };
    reader.readAsDataURL(file);
  }

  // --- Diagnósticos ---
  function handleAddDiagnosis() {
    onChange((prev) => ({
      ...prev,
      diagnoses: [
        ...prev.diagnoses,
        {
          id: `hc-diag-${Date.now()}-${prev.diagnoses.length}`,
          diagnosis: "",
          cie10: "",
        },
      ],
    }));
  }

  function handleUpdateDiagnosis(
    id: string,
    field: "diagnosis" | "cie10",
    value: string,
  ) {
    onChange((prev) => ({
      ...prev,
      diagnoses: prev.diagnoses.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    }));
  }

  function handleRemoveDiagnosis(id: string) {
    onChange((prev) => ({
      ...prev,
      diagnoses:
        prev.diagnoses.length > 1
          ? prev.diagnoses.filter((row) => row.id !== id)
          : [{ id: "hc-diag-1", diagnosis: "", cie10: "" }],
    }));
  }

  // --- Plan de Trabajo (Pendientes) ---
  function handleAddWorkPlanItem() {
    onChange((prev) => ({
      ...prev,
      workPlan: [
        ...prev.workPlan,
        {
          id: `hc-plan-${Date.now()}-${prev.workPlan.length}`,
          description: "",
          date: getTodayIsoDate(),
        },
      ],
    }));
  }

  function handleImportFromPatientTasks() {
    if (patientTasks.length === 0) return;
    onChange((prev) => {
      const existingLower = new Set(
        prev.workPlan.map((item) => item.description.trim().toLowerCase()),
      );
      const additions = patientTasks
        .filter((task) => !existingLower.has(task.title.trim().toLowerCase()))
        .map((task, idx) => ({
          id: `hc-plan-${Date.now()}-${idx}`,
          description: task.title,
          date: task.scheduledDate || getTodayIsoDate(),
          syncedToPending: true,
        }));
      if (additions.length === 0) return prev;
      return {
        ...prev,
        workPlan: [...prev.workPlan, ...additions],
      };
    });
    notify("Pendientes del paciente cargados en Plan de Trabajo.");
  }

  function handleSendPlanItemToPendings(itemId: string) {
    if (!patient) {
      notify(
        "Guarda primero esta HC de Ingreso para enviar ítems a Lista de Pendientes.",
      );
      return;
    }
    const item = record.workPlan.find((row) => row.id === itemId);
    if (!item || !item.description.trim()) return;
    const duplicateInPendings = patientTasks.some((task) =>
      isSamePendingTitle(task.title, item.description),
    );
    if (duplicateInPendings) {
      notify(
        `Ya existe "${item.description.trim()}" en Lista de Pacientes (pendientes).`,
      );
      return;
    }
    onAddPendingToPatient(
      patient.id,
      item.description.trim(),
      item.date || getTodayIsoDate(),
    );
    onChange((prev) => ({
      ...prev,
      workPlan: prev.workPlan.map((row) =>
        row.id === itemId ? { ...row, syncedToPending: true } : row,
      ),
    }));
    const createdTitle = item.description.trim();
    setCreatedPendingBanner(createdTitle);
    notify(`Se creó pendiente "${createdTitle}"`);
  }

  function handleUpdateWorkPlanItem(
    id: string,
    field: "description" | "date",
    value: string,
  ) {
    onChange((prev) => ({
      ...prev,
      workPlan: prev.workPlan.map((row) =>
        row.id === id ? { ...row, [field]: value } : row,
      ),
    }));
  }

  function handleRemoveWorkPlanItem(id: string) {
    onChange((prev) => ({
      ...prev,
      workPlan: prev.workPlan.filter((row) => row.id !== id),
    }));
  }

  // --- Tratamiento ---
  function handleAddTreatment() {
    onChange((prev) => ({
      ...prev,
      treatments: [
        ...prev.treatments,
        {
          id: `hc-tr-${Date.now()}-${prev.treatments.length}`,
          indication: "",
        },
      ],
    }));
  }

  function handleUpdateTreatment(id: string, value: string) {
    onChange((prev) => ({
      ...prev,
      treatments: prev.treatments.map((item) =>
        item.id === id ? { ...item, indication: value } : item,
      ),
    }));
  }

  function handleRemoveTreatment(id: string) {
    onChange((prev) => ({
      ...prev,
      treatments:
        prev.treatments.length > 1
          ? prev.treatments.filter((item) => item.id !== id)
          : [{ id: "hc-tr-1", indication: "" }],
    }));
  }

  return (
    <div className="divide-border divide-y">
      {feedbackMessage ? (
        <div className="border-status-done-border bg-status-done-soft text-status-done-foreground flex items-center justify-between gap-2 px-4 py-2 text-xs font-medium">
          <span className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
            <span>{feedbackMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedbackMessage("")}
            className="text-status-done-foreground/80 hover:text-status-done-foreground cursor-pointer text-[11px] font-semibold underline"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {/* III. EXÁMENES AUXILIARES */}
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-foreground text-xs font-bold tracking-wider uppercase underline underline-offset-4 sm:text-sm">
            III. EXÁMENES AUXILIARES
          </h3>
          <Badge variant="primary">Laboratorios e Imágenes</Badge>
        </div>

        {/* Subbloque Laboratorios */}
        <div className="border-primary-border bg-primary-soft/25 space-y-3 rounded-xl border p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-foreground flex items-center gap-1.5 text-xs font-bold uppercase">
              <FlaskConical
                className="text-primary h-4 w-4 shrink-0"
                strokeWidth={1.85}
              />
              <span>LABORATORIOS</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {patientLabRecords.length > 0 ? (
                <>
                  <select
                    aria-label="Importar resultado de laboratorio"
                    value={selectedLabId}
                    onChange={(event) =>
                      handleImportSingleLab(event.target.value)
                    }
                    className="border-border bg-card text-foreground focus-visible:border-primary focus-visible:ring-ring rounded-xl border px-2.5 py-1.5 text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <option value="">Cargar de Laboratorio...</option>
                    {patientLabRecords.map((lab) => (
                      <option key={lab.id} value={lab.id}>
                        {lab.panelTitle} ·{" "}
                        {formatDateDMY(lab.collectedAt.slice(0, 10))}
                      </option>
                    ))}
                  </select>
                  {latestLabOptions.length > 1 ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleImportAllLatestLabs}
                      className="h-8 px-2.5 text-xs"
                    >
                      <span>Últimos ({latestLabOptions.length})</span>
                    </Button>
                  ) : null}
                </>
              ) : null}

              <Button
                variant="secondary"
                size="sm"
                onClick={handleAddEmptyLab}
                className="h-8 px-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Agregar lab</span>
              </Button>
            </div>
          </div>

          {record.auxiliaryLabs.length === 0 ? (
            <p className="text-muted-foreground py-2 text-center text-xs">
              Sin resultados de laboratorio añadidos. Carga desde el combo de
              Laboratorio o pulsa &ldquo;Agregar lab&rdquo;.
            </p>
          ) : (
            <div className="space-y-2">
              {record.auxiliaryLabs.map((item, index) => (
                <div
                  key={item.id}
                  className="border-border bg-card grid grid-cols-1 gap-2 rounded-xl border p-2.5 md:grid-cols-12 md:items-start"
                >
                  <input
                    type="date"
                    aria-label={`Fecha laboratorio ${index + 1}`}
                    value={item.date}
                    onChange={(event) =>
                      handleUpdateLab(item.id, "date", event.target.value)
                    }
                    className={cn(INPUT_CLASS, "tabular-nums md:col-span-3")}
                  />
                  <div className="md:col-span-3">
                    <SuggestInput
                      value={item.category}
                      onChange={(val) =>
                        handleUpdateLab(item.id, "category", val)
                      }
                      suggestions={HC_LAB_CATEGORY_OPTIONS.filter(
                        (cat) => cat.toUpperCase() !== "OTRO",
                      )}
                      customOptionLabel="Escribir otro..."
                      placeholder="Seleccionar o escribir laboratorio..."
                    />
                  </div>
                  <div className="flex items-start gap-1.5 md:col-span-6">
                    <textarea
                      rows={2}
                      value={item.result}
                      onChange={(event) =>
                        handleUpdateLab(item.id, "result", event.target.value)
                      }
                      placeholder="Ej. LEUC 17.06 HB 13.7 HTO 40.3 PLAQ 231K CREA 1.15 UREA 31.4"
                      aria-label={`Resultado laboratorio ${index + 1}`}
                      className={INPUT_CLASS}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          type: "lab",
                          id: item.id,
                          label: item.category || "examen de laboratorio",
                        })
                      }
                      aria-label={`Eliminar laboratorio ${index + 1}`}
                      className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary mt-1 shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Subbloque Imágenes */}
        <div className="border-border bg-muted/25 space-y-3 rounded-xl border p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-foreground flex items-center gap-1.5 text-xs font-bold uppercase">
              <FileImage
                className="text-primary h-4 w-4 shrink-0"
                strokeWidth={1.85}
              />
              <span>IMÁGENES Y ESTUDIOS</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {patientAttachments.length > 0 ? (
                <select
                  aria-label="Importar estudio de imagen del paciente"
                  value={selectedImageId}
                  onChange={(event) =>
                    handleImportAttachment(event.target.value)
                  }
                  className="border-border bg-card text-foreground focus-visible:border-primary focus-visible:ring-ring rounded-xl border px-2.5 py-1.5 text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none"
                >
                  <option value="">Cargar de Imágenes...</option>
                  {patientAttachments.map(({ attachment, sourceLabel }) => (
                    <option key={attachment.id} value={attachment.id}>
                      {sourceLabel !== "Paciente" ? `${sourceLabel} · ` : ""}
                      {attachment.name}
                    </option>
                  ))}
                </select>
              ) : null}

              <Button
                variant="secondary"
                size="sm"
                onClick={handleAddEmptyImage}
                className="h-8 px-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Agregar imagen</span>
              </Button>
            </div>
          </div>

          {record.auxiliaryImages.length === 0 ? (
            <p className="text-muted-foreground py-2 text-center text-xs">
              Sin estudios de imágenes añadidos. Carga desde los adjuntos del
              paciente o pulsa &ldquo;Agregar imagen&rdquo;.
            </p>
          ) : (
            <div className="space-y-2">
              {record.auxiliaryImages.map((img, index) => (
                <div
                  key={img.id}
                  className="border-border bg-card grid grid-cols-1 gap-2 rounded-xl border p-2.5 md:grid-cols-12 md:items-start"
                >
                  <input
                    type="date"
                    aria-label={`Fecha imagen ${index + 1}`}
                    value={img.date}
                    onChange={(event) =>
                      handleUpdateImage(img.id, "date", event.target.value)
                    }
                    className={cn(INPUT_CLASS, "tabular-nums md:col-span-3")}
                  />
                  <div className="md:col-span-3">
                    <SuggestInput
                      value={img.modality}
                      onChange={(val) =>
                        handleUpdateImage(img.id, "modality", val)
                      }
                      suggestions={HC_IMAGE_MODALITY_OPTIONS.filter(
                        (mod) => mod.toUpperCase() !== "OTRO",
                      )}
                      customOptionLabel="Escribir otro..."
                      placeholder="Seleccionar o escribir estudio..."
                    />
                  </div>
                  <div className="flex items-start gap-1.5 md:col-span-6">
                    <textarea
                      rows={2}
                      value={img.findings}
                      onChange={(event) =>
                        handleUpdateImage(
                          img.id,
                          "findings",
                          event.target.value,
                        )
                      }
                      placeholder="Ej. ECOGRAFÍA RENAL: Litiasis renal derecha..."
                      aria-label={`Informe de imagen ${index + 1}`}
                      className={INPUT_CLASS}
                    />
                    <label
                      title="Adjuntar imagen"
                      className="border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground mt-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors"
                    >
                      <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.85} />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            handleUploadImageFile(img.id, file);
                          }
                          event.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          type: "image",
                          id: img.id,
                          label: img.modality || "estudio de imagen",
                        })
                      }
                      aria-label={`Eliminar imagen ${index + 1}`}
                      className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary mt-1 shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                  {img.imageDataUrl ? (
                    <div className="flex items-center gap-2.5 pt-1 md:col-span-12">
                      <div className="relative inline-block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.imageDataUrl}
                          alt={img.imageName || `Estudio ${index + 1}`}
                          className="border-border h-16 w-24 rounded-lg border object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateImage(img.id, "imageDataUrl", "")
                          }
                          title="Quitar imagen adjunta"
                          aria-label="Quitar imagen adjunta"
                          className="border-border bg-card text-foreground hover:bg-status-alert hover:text-white absolute -top-1.5 -right-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border shadow-xs transition-colors"
                        >
                          <X className="h-3 w-3" strokeWidth={2.25} />
                        </button>
                      </div>
                      {img.imageName ? (
                        <span className="text-muted-foreground truncate text-xs">
                          {img.imageName}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* IV. DIAGNÓSTICOS | CIE-10 */}
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Stethoscope
              className="text-primary h-4 w-4 shrink-0"
              strokeWidth={1.85}
            />
            <h3 className="text-foreground text-xs font-bold tracking-wider uppercase underline underline-offset-4 sm:text-sm">
              IV. DIAGNÓSTICOS
            </h3>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleAddDiagnosis}
            className="h-8 px-2.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Agregar diagnóstico</span>
          </Button>
        </div>

        <div className="border-border overflow-hidden rounded-xl border">
          <div className="border-border bg-muted/50 grid grid-cols-12 gap-2 border-b px-3 py-2 text-[11px] font-bold tracking-wider uppercase">
            <span className="text-foreground col-span-8 sm:col-span-9">
              Diagnóstico
            </span>
            <span className="text-muted-foreground col-span-4 font-mono sm:col-span-3">
              CIE-10
            </span>
          </div>

          <div className="divide-border divide-y">
            {record.diagnoses.map((row, index) => (
              <div
                key={row.id}
                className="grid grid-cols-12 items-center gap-2 px-3 py-2"
              >
                <div className="col-span-8 flex items-center gap-2 sm:col-span-9">
                  <span className="text-muted-foreground w-5 shrink-0 font-mono text-xs font-bold tabular-nums">
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    value={row.diagnosis}
                    onChange={(event) =>
                      handleUpdateDiagnosis(
                        row.id,
                        "diagnosis",
                        event.target.value,
                      )
                    }
                    placeholder={`Diagnóstico ${index + 1}...`}
                    aria-label={`Diagnóstico ${index + 1}`}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="col-span-4 flex items-center gap-1.5 sm:col-span-3">
                  <input
                    type="text"
                    value={row.cie10}
                    onChange={(event) =>
                      handleUpdateDiagnosis(
                        row.id,
                        "cie10",
                        event.target.value,
                      )
                    }
                    placeholder="Ej. N20.0"
                    aria-label={`Código CIE-10 diagnóstico ${index + 1}`}
                    className={cn(INPUT_CLASS, "font-mono uppercase")}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        type: "diagnosis",
                        id: row.id,
                        label: row.diagnosis.trim() || `Diagnóstico ${index + 1}`,
                      })
                    }
                    aria-label={`Eliminar diagnóstico ${index + 1}`}
                    className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* V. PLAN DE TRABAJO (Integrado con Pendientes) */}
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <ClipboardCheck
              className="text-primary h-4 w-4 shrink-0"
              strokeWidth={1.85}
            />
            <h3 className="text-foreground text-xs font-bold tracking-wider uppercase sm:text-sm">
              V. PLAN DE TRABAJO
            </h3>
            <Badge variant="pending">Pendientes</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {patientTasks.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleImportFromPatientTasks}
                className="h-8 px-2.5 text-xs"
              >
                <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>Cargar pendientes ({patientTasks.length})</span>
              </Button>
            ) : null}

            <Button
              variant="secondary"
              size="sm"
              onClick={handleAddWorkPlanItem}
              className="h-8 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Agregar ítem</span>
            </Button>
          </div>
        </div>

        {record.workPlan.length === 0 ? (
          <div className="border-border bg-muted/25 text-muted-foreground rounded-xl border border-dashed px-4 py-4 text-center text-xs">
            Sin ítems en Plan de Trabajo. Puedes agregar estudios o tareas y
            enviarlas directamente a Lista de Pendientes.
          </div>
        ) : (
          <div className="space-y-2">
            {record.workPlan.map((item, index) => {
              const alreadyInPendings = patientTasks.some((t) =>
                isSamePendingTitle(t.title, item.description),
              );
              const isLocked = Boolean(item.syncedToPending || alreadyInPendings);
              return (
              <div
                key={item.id}
                className="border-border bg-card flex flex-col gap-2 rounded-xl border p-2.5 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  value={item.description}
                  disabled={isLocked}
                  onChange={(event) =>
                    handleUpdateWorkPlanItem(
                      item.id,
                      "description",
                      event.target.value,
                    )
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !isLocked) {
                      event.preventDefault();
                      handleSendPlanItemToPendings(item.id);
                    }
                  }}
                  placeholder="Ej. PENDIENTE RESULTADOS PSA / Presiona Enter para crear pendiente"
                  aria-label={`Ítem de plan de trabajo ${index + 1}`}
                  title={
                    isLocked
                      ? "Ya agregado a Pendientes; edítalo desde Lista de Pendientes"
                      : "Presiona Enter para crear pendiente"
                  }
                  className={cn(
                    INPUT_CLASS,
                    "flex-1",
                    isLocked && "bg-muted/50 text-muted-foreground cursor-not-allowed",
                  )}
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    aria-label={`Fecha plan ${index + 1}`}
                    value={item.date}
                    disabled={isLocked}
                    onChange={(event) =>
                      handleUpdateWorkPlanItem(
                        item.id,
                        "date",
                        event.target.value,
                      )
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !isLocked) {
                        event.preventDefault();
                        handleSendPlanItemToPendings(item.id);
                      }
                    }}
                    className={cn(
                      INPUT_CLASS,
                      "w-36 tabular-nums",
                      isLocked && "bg-muted/50 text-muted-foreground cursor-not-allowed",
                    )}
                  />

                  {item.syncedToPending ? (
                    <Badge
                      variant="done"
                      className="shrink-0 px-2 py-1 text-[11px]"
                    >
                      En Pendientes
                    </Badge>
                  ) : alreadyInPendings ? (
                    <Badge
                      variant="pending"
                      className="shrink-0 px-2 py-1 text-[11px]"
                      title="Este ítem ya existe en Lista de Pacientes"
                    >
                      Ya existe en Lista
                    </Badge>
                  ) : null}

                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        type: "workPlan",
                        id: item.id,
                        label:
                          item.description.trim() ||
                          `Ítem de plan ${index + 1}`,
                      })
                    }
                    aria-label={`Eliminar ítem de plan ${index + 1}`}
                    className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {/* VI. TRATAMIENTO + Firmas opcionales */}
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Pill
              className="text-primary h-4 w-4 shrink-0"
              strokeWidth={1.85}
            />
            <h3 className="text-foreground text-xs font-bold tracking-wider uppercase underline underline-offset-4 sm:text-sm">
              VI. TRATAMIENTO
            </h3>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleAddTreatment}
            className="h-8 px-2.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Agregar indicación</span>
          </Button>
        </div>

        <div className="space-y-2">
          {record.treatments.map((item, index) => (
            <div key={item.id} className="flex items-center gap-2">
              <span className="text-muted-foreground w-5 shrink-0 font-mono text-xs font-bold tabular-nums">
                {index + 1}.
              </span>
              <input
                type="text"
                value={item.indication}
                onChange={(event) =>
                  handleUpdateTreatment(item.id, event.target.value)
                }
                placeholder="Ej. PARACETAMOL 1 GR VO CADA 08 HORAS / DIETA BLANDA..."
                aria-label={`Indicación de tratamiento ${index + 1}`}
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() =>
                  setPendingDelete({
                    type: "treatment",
                    id: item.id,
                    label:
                      item.indication.trim() || `Indicación ${index + 1}`,
                  })
                }
                aria-label={`Eliminar indicación ${index + 1}`}
                className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ))}
        </div>

        {/* Bloque de firmas alineado a la derecha (*opcional) */}
        <div className="border-border flex flex-col items-end gap-2.5 border-t pt-4">
          <span className="text-muted-foreground text-[11px] font-semibold italic">
            *opcional (marque para habilitar e imprimir)
          </span>
          <div className="w-full space-y-2 sm:max-w-sm">
            <div className="flex flex-col gap-1.5">
              <label className="text-foreground flex cursor-pointer items-center gap-2 text-xs font-bold uppercase select-none">
                <input
                  type="checkbox"
                  checked={Boolean(record.showPerformedBy)}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      showPerformedBy: event.target.checked,
                    }))
                  }
                  className="accent-primary h-4 w-4 cursor-pointer rounded"
                />
                <span>REALIZADO POR</span>
              </label>
              {record.showPerformedBy ? (
                <input
                  id="hc-performed-by"
                  type="text"
                  aria-label="Realizado por"
                  value={record.performedBy}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      performedBy: event.target.value,
                    }))
                  }
                  placeholder="Ej. MR1. ..."
                  className={LINE_INPUT_CLASS}
                />
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-foreground flex cursor-pointer items-center gap-2 text-xs font-bold uppercase select-none">
                <input
                  type="checkbox"
                  checked={Boolean(record.showInChargeOf)}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      showInChargeOf: event.target.checked,
                    }))
                  }
                  className="accent-primary h-4 w-4 cursor-pointer rounded"
                />
                <span>A CARGO DE</span>
              </label>
              {record.showInChargeOf ? (
                <input
                  id="hc-in-charge-of"
                  type="text"
                  aria-label="A cargo de"
                  value={record.inChargeOf}
                  onChange={(event) =>
                    onChange((prev) => ({
                      ...prev,
                      inChargeOf: event.target.value,
                    }))
                  }
                  placeholder="Ej. DR. ..."
                  className={LINE_INPUT_CLASS}
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {createdPendingBanner && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pendiente creado"
          onClick={() => setCreatedPendingBanner(null)}
          className="animate-in fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px] duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="border-border bg-card animate-in zoom-in-95 w-full max-w-[300px] rounded-2xl border p-5 text-center shadow-xl duration-200"
          >
            <div className="bg-status-done-soft text-status-done ring-status-done/20 animate-in zoom-in-50 mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ring-4 duration-300">
              <Check className="h-6 w-6" strokeWidth={2.5} />
            </div>
            <p className="text-foreground text-sm font-bold">
              Se creó como pendiente:
            </p>
            <p className="text-muted-foreground mt-1 truncate text-xs font-medium">
              {createdPendingBanner}
            </p>
            <Button
              variant="primary"
              size="sm"
              autoFocus
              onClick={() => setCreatedPendingBanner(null)}
              className="mt-4 px-5"
            >
              Aceptar
            </Button>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={pendingDelete !== null}
        title="¿Está seguro de eliminar este elemento?"
        description={
          pendingDelete
            ? `Se eliminará "${pendingDelete.label}" de esta HCL de Ingreso. Esta acción no se puede deshacer.`
            : "Esta acción no se puede deshacer."
        }
        onConfirm={() => {
          if (!pendingDelete) return;
          if (pendingDelete.type === "lab") handleRemoveLab(pendingDelete.id);
          else if (pendingDelete.type === "image")
            handleRemoveImage(pendingDelete.id);
          else if (pendingDelete.type === "diagnosis")
            handleRemoveDiagnosis(pendingDelete.id);
          else if (pendingDelete.type === "workPlan")
            handleRemoveWorkPlanItem(pendingDelete.id);
          else if (pendingDelete.type === "treatment")
            handleRemoveTreatment(pendingDelete.id);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
