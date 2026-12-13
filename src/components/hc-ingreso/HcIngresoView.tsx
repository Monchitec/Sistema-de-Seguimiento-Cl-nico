"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BedDouble,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileDown,
  FlaskConical,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Users,
} from "lucide-react";
import { HcAdmissionNoteForm } from "@/components/hc-ingreso/HcAdmissionNoteForm";
import { HcIngresoForm } from "@/components/hc-ingreso/HcIngresoForm";
import { HcIngresoPrintPreviewModal } from "@/components/hc-ingreso/HcIngresoPrintPreviewModal";
import {
  usePendingStore,
  type NewPatientPayload,
} from "@/components/shared/providers/PendingStoreProvider";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Input } from "@/components/shared/ui/Input";
import { cn } from "@/lib/cn";
import { formatDateDMY, getTodayIsoDate } from "@/lib/dates";
import { getLatestPatientLabOptions } from "@/lib/epicrisisLabs";
import { exportHcIngresoToWord } from "@/lib/hcIngresoWordExport";
import { getPatientFullName } from "@/lib/patient";
import { matchesPatientQuery } from "@/lib/workflow";
import {
  buildVirtualPatientFromHc,
  createBlankHcIngresoRecord,
  createDefaultHcIngresoRecord,
  type HcIngresoRecord,
  type HcMaritalStatusOption,
  type HcRaceOption,
} from "@/types/hcIngreso";
import type { LabRecord } from "@/types/lab";
import type {
  HospitalBed,
  MaritalStatus,
  Patient,
  PatientRace,
  PatientSide,
} from "@/types/patient";
import type { PendingTask } from "@/types/pending";

type ActiveHcTab = "hc" | "nota";

function mapHcRaceToPatientRace(race: HcRaceOption): PatientRace | undefined {
  switch (race) {
    case "MESTIZO":
      return "mestizo";
    case "CAUCÁSICO":
      return "blanco";
    case "NEGRO":
      return "negro";
    case "INDIO":
      return "indigena";
    case "ASIÁTICO":
      return "asiatico";
    default:
      return undefined;
  }
}

function mapHcMaritalToPatientMarital(
  status: HcMaritalStatusOption,
): MaritalStatus | undefined {
  switch (status) {
    case "SOLTERO":
      return "soltero";
    case "CASADO":
      return "casado";
    case "VIUDO":
      return "viudo";
    case "DIVORCIADO":
    case "SEPARADO":
      return "divorciado";
    default:
      return undefined;
  }
}

function normalizeBedFromDraft(
  rawBed: string,
  section: string,
  beds: HospitalBed[],
): { bedNumber: string; side?: PatientSide } {
  const clean = rawBed.trim();
  const matched = beds.find(
    (bed) =>
      bed.label.toLowerCase() === clean.toLowerCase() ||
      bed.label.replace(/^Cama\s+/i, "").toLowerCase() === clean.toLowerCase(),
  );
  if (matched) {
    return { bedNumber: matched.label, side: matched.side };
  }

  const bedNumber = !clean
    ? "Sin cama"
    : clean.toLowerCase().startsWith("cama")
      ? clean
      : `Cama ${clean}`;

  const upperSection = section.toUpperCase();
  const side: PatientSide | undefined = upperSection.includes("LADO Z")
    ? "Z"
    : upperSection.includes("LADO A")
      ? "A"
      : undefined;

  return { bedNumber, side };
}

function buildNewPatientPayloadFromHc(
  draft: HcIngresoRecord,
  beds: HospitalBed[],
): NewPatientPayload {
  const { bedNumber, side } = normalizeBedFromDraft(
    draft.bedLabel,
    draft.section,
    beds,
  );
  return {
    dni: draft.hclNumber.trim() || draft.dniNumber.trim() || "S/N",
    firstName: draft.firstName.trim() || "Paciente",
    paternalLastName: draft.paternalLastName.trim(),
    maternalLastName: draft.maternalLastName.trim(),
    bedNumber,
    phone: draft.contactPhone.trim() || undefined,
    side,
    admissionDate:
      draft.wardAdmissionDate || draft.creationDate || getTodayIsoDate(),
    race: mapHcRaceToPatientRace(draft.race),
    occupation: draft.occupation.trim() || undefined,
    maritalStatus: mapHcMaritalToPatientMarital(draft.maritalStatus),
    address: draft.address.trim() || undefined,
    sex:
      draft.sex === "MASCULINO"
        ? "M"
        : draft.sex === "FEMENINO"
          ? "F"
          : undefined,
  };
}

interface HcIngresoWorkspaceProps {
  patient: Patient | null;
  savedRecord: HcIngresoRecord | undefined;
  labRecords: LabRecord[];
  patientTasks: PendingTask[];
  beds: HospitalBed[];
  onSaveExisting: (record: HcIngresoRecord) => void;
  onSaveNew: (record: HcIngresoRecord, payload: NewPatientPayload) => void;
  onClear: (patientId: string) => void;
  onBackToList: () => void;
  onAddPendingToPatient: (
    patientId: string,
    title: string,
    scheduledDate: string,
  ) => void;
}

const NEW_HC_DRAFT_STORAGE_KEY = "ssc:hc-ingreso:new-draft";

function loadNewHcDraftFromStorage(): HcIngresoRecord {
  if (typeof window === "undefined") return createBlankHcIngresoRecord();
  try {
    const raw = window.localStorage.getItem(NEW_HC_DRAFT_STORAGE_KEY);
    if (!raw) return createBlankHcIngresoRecord();
    return { ...createBlankHcIngresoRecord(), ...(JSON.parse(raw) as Partial<HcIngresoRecord>) };
  } catch {
    return createBlankHcIngresoRecord();
  }
}

function HcIngresoWorkspace({
  patient,
  savedRecord,
  labRecords,
  patientTasks,
  beds,
  onSaveExisting,
  onSaveNew,
  onClear,
  onBackToList,
  onAddPendingToPatient,
}: HcIngresoWorkspaceProps) {
  const isNewMode = patient === null;
  const [draft, setDraft] = useState<HcIngresoRecord>(() => {
    if (!patient) return loadNewHcDraftFromStorage();
    if (!savedRecord) return createDefaultHcIngresoRecord(patient);
    return {
      ...savedRecord,
      firstName: savedRecord.firstName ?? patient.firstName ?? "",
      paternalLastName:
        savedRecord.paternalLastName ?? patient.paternalLastName ?? "",
      maternalLastName:
        savedRecord.maternalLastName ?? patient.maternalLastName ?? "",
    };
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveHcTab>("hc");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [validationError, setValidationError] = useState("");

  const latestDraftRef = useRef(draft);
  latestDraftRef.current = draft;
  const hasUnsavedRef = useRef(hasUnsavedChanges);
  hasUnsavedRef.current = hasUnsavedChanges;

  useEffect(() => {
    if (!isNewMode) return;
    try {
      window.localStorage.setItem(
        NEW_HC_DRAFT_STORAGE_KEY,
        JSON.stringify(draft),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [draft, isNewMode]);

  useEffect(() => {
    if (isNewMode || !hasUnsavedChanges) return;
    window.dispatchEvent(
      new CustomEvent("hc-ingreso:status", { detail: { savedState: "saving" } }),
    );
    const timer = window.setTimeout(() => {
      onSaveExisting(latestDraftRef.current);
      setHasUnsavedChanges(false);
      window.dispatchEvent(
        new CustomEvent("hc-ingreso:status", { detail: { savedState: "saved" } }),
      );
    }, 600);
    return () => window.clearTimeout(timer);
  }, [draft, hasUnsavedChanges, isNewMode, onSaveExisting]);

  useEffect(() => {
    return () => {
      if (!isNewMode && hasUnsavedRef.current) {
        onSaveExisting(latestDraftRef.current);
      }
    };
  }, [isNewMode, onSaveExisting]);

  const latestLabOptions = useMemo(
    () => (patient ? getLatestPatientLabOptions(labRecords, patient.id) : []),
    [labRecords, patient],
  );

  const exportPatient = useMemo(
    () => buildVirtualPatientFromHc(draft, patient),
    [draft, patient],
  );

  function handleDraftChange(
    updater: (prev: HcIngresoRecord) => HcIngresoRecord,
  ) {
    setDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
    if (validationError) setValidationError("");
  }

  function handleSave() {
    if (isNewMode) {
      const hasIdentity =
        Boolean(draft.firstName.trim()) ||
        Boolean(draft.paternalLastName.trim()) ||
        Boolean(draft.hclNumber.trim());
      if (!hasIdentity) {
        setValidationError(
          "Ingresa al menos el Nombre, Apellido Paterno o HCL en la tabla superior para guardar esta HC de Ingreso.",
        );
        setActiveTab("hc");
        return;
      }
      const payload = buildNewPatientPayloadFromHc(draft, beds);
      try {
        window.localStorage.removeItem(NEW_HC_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
      onSaveNew(draft, payload);
      setHasUnsavedChanges(false);
      return;
    }

    onSaveExisting(draft);
    setHasUnsavedChanges(false);
  }

  function handleOpenPreview() {
    if (!isNewMode && hasUnsavedChanges) {
      onSaveExisting(draft);
      setHasUnsavedChanges(false);
    }
    setIsPreviewOpen(true);
  }

  async function handleQuickExportWord() {
    if (isExportingWord) return;
    if (!isNewMode && hasUnsavedChanges) {
      onSaveExisting(draft);
      setHasUnsavedChanges(false);
    }
    setIsExportingWord(true);
    try {
      await exportHcIngresoToWord(exportPatient, draft, activeTab);
    } finally {
      setIsExportingWord(false);
    }
  }

  function handleResetDraft() {
    if (isNewMode) {
      try {
        window.localStorage.removeItem(NEW_HC_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
      setDraft(createBlankHcIngresoRecord());
      setHasUnsavedChanges(false);
      setValidationError("");
      return;
    }
    const fresh = createDefaultHcIngresoRecord(patient);
    setDraft(fresh);
    onClear(patient.id);
    setHasUnsavedChanges(false);
  }

  useEffect(() => {
    const onHeaderAction = (e: Event) => {
      const action = (e as CustomEvent<"reset" | "save" | "preview">).detail;
      if (action === "reset") {
        handleResetDraft();
      } else if (action === "save") {
        handleSave();
      } else if (action === "preview") {
        handleOpenPreview();
      }
    };
    window.addEventListener("hc-ingreso:action", onHeaderAction);
    return () => {
      window.removeEventListener("hc-ingreso:action", onHeaderAction);
    };
  });

  return (
    <div className="space-y-4 pb-8">
      {validationError ? (
        <div
          role="alert"
          className="border-status-alert-border bg-status-alert-soft text-status-alert-foreground mx-auto flex max-w-4xl items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium"
        >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>{validationError}</span>
            </div>
          ) : null}

      {activeTab === "hc" ? (
        <HcIngresoForm
          patient={patient}
          record={draft}
          labRecords={labRecords}
          latestLabOptions={latestLabOptions}
          patientTasks={patientTasks}
          onChange={handleDraftChange}
          onAddPendingToPatient={onAddPendingToPatient}
        />
      ) : (
        <HcAdmissionNoteForm record={draft} onChange={handleDraftChange} />
      )}

      <HcIngresoPrintPreviewModal
        key={isPreviewOpen ? `hc-preview-${activeTab}` : "hc-preview-closed"}
        open={isPreviewOpen}
        patient={exportPatient}
        record={draft}
        initialScope={activeTab}
        onClose={() => setIsPreviewOpen(false)}
      />
    </div>
  );
}

export function HcIngresoView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedPatientId = searchParams.get("patientId");
  const isNewHcMode = searchParams.get("nuevo") === "1";

  const {
    yearPatients: patients,
    tasks,
    labRecords,
    beds,
    hcIngresoRecords,
    saveHcIngreso,
    clearHcIngreso,
    addPatient,
    addPendingToPatient,
  } = usePendingStore();

  const [listSearch, setListSearch] = useState("");

  useEffect(() => {
    const onListSearch = (e: Event) => {
      setListSearch((e as CustomEvent<string>).detail ?? "");
    };
    window.addEventListener("hc-ingreso:list-search", onListSearch);
    return () => {
      window.removeEventListener("hc-ingreso:list-search", onListSearch);
    };
  }, []);

  const activePatient = useMemo(() => {
    if (!selectedPatientId) return null;
    return patients.find((p) => p.id === selectedPatientId) ?? null;
  }, [patients, selectedPatientId]);

  const hcEntries = useMemo(() => {
    return Object.values(hcIngresoRecords)
      .map((record) => {
        const linkedPatient = patients.find((p) => p.id === record.patientId);
        const hcl = record.hclNumber.trim() || linkedPatient?.dni || "S/N";
        const fullName =
          [record.firstName, record.paternalLastName, record.maternalLastName]
            .map((part) => part.trim())
            .filter(Boolean)
            .join(" ") ||
          (linkedPatient ? getPatientFullName(linkedPatient) : "Paciente");
        const admissionDate =
          record.wardAdmissionDate ||
          record.creationDate ||
          linkedPatient?.admissionDate ||
          "";
        const section = record.section?.trim() || "2BE";
        const bed =
          record.bedLabel?.trim() || linkedPatient?.bedNumber || "—";

        return {
          patientId: record.patientId,
          record,
          hcl,
          fullName,
          admissionDate,
          section,
          bed,
        };
      })
      .sort((a, b) =>
        (b.record.updatedAt || b.admissionDate || "").localeCompare(
          a.record.updatedAt || a.admissionDate || "",
        ),
      );
  }, [hcIngresoRecords, patients]);

  const filteredHcEntries = useMemo(() => {
    const query = listSearch.trim().toLowerCase();
    if (!query) return hcEntries;
    return hcEntries.filter((entry) => {
      return (
        entry.hcl.toLowerCase().includes(query) ||
        entry.fullName.toLowerCase().includes(query) ||
        entry.section.toLowerCase().includes(query) ||
        entry.bed.toLowerCase().includes(query)
      );
    });
  }, [hcEntries, listSearch]);

  const activePatientTasks = useMemo(() => {
    if (!activePatient) return [];
    return tasks.filter((task) => task.patientId === activePatient.id);
  }, [tasks, activePatient]);

  function handleStartNewHc() {
    router.replace("/hc-ingreso?nuevo=1");
  }

  function handleBackToList() {
    router.replace("/hc-ingreso");
  }

  function handleSaveNewHc(
    record: HcIngresoRecord,
    payload: NewPatientPayload,
  ) {
    const newPatientId = addPatient(payload);
    saveHcIngreso({
      ...record,
      patientId: newPatientId,
      bedLabel: payload.bedNumber,
    });
    router.replace(`/hc-ingreso?patientId=${encodeURIComponent(newPatientId)}`);
  }

  const showWorkspace = Boolean(activePatient) || isNewHcMode;

  return (
    <section aria-label="Módulo de HC de Ingreso" className="space-y-4">
      {!showWorkspace ? (
        <div className="animate-fade-up space-y-4">
          {/* Tabla principal de HCs creadas */}
          {hcEntries.length === 0 ? (
            <Card className="p-8">
              <EmptyState
                icon={<Users className="h-7 w-7" strokeWidth={1.75} />}
                title="No hay historias clínicas creadas"
                description="Crea una nueva HC de Ingreso para registrar al paciente y completar su historia clínica."
                action={
                  <Button variant="primary" onClick={handleStartNewHc}>
                    <Plus className="h-4 w-4" strokeWidth={2} />
                    <span>Nueva HC</span>
                  </Button>
                }
              />
            </Card>
          ) : filteredHcEntries.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground text-sm">
                No se encontraron historias clínicas que coincidan con &ldquo;
                {listSearch}&rdquo;.
              </p>
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-border bg-muted/40 text-muted-foreground border-b text-[11px] font-bold tracking-wider uppercase">
                      <th className="px-4 py-3">HCL</th>
                      <th className="px-4 py-3">Nombre y Apellido</th>
                      <th className="px-4 py-3">Fecha de Ingreso</th>
                      <th className="px-4 py-3">Sección</th>
                      <th className="px-4 py-3">Cama</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-border divide-y text-sm">
                    {filteredHcEntries.map((entry) => (
                      <tr
                        key={entry.patientId}
                        onClick={() =>
                          router.replace(
                            `/hc-ingreso?patientId=${encodeURIComponent(entry.patientId)}`,
                          )
                        }
                        className="hover:bg-muted/40 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="border-border bg-card text-foreground inline-block rounded-lg border px-2 py-0.5 font-mono text-xs tabular-nums">
                            {entry.hcl}
                          </span>
                        </td>
                        <td className="text-foreground px-4 py-3 font-bold">
                          {entry.fullName}
                        </td>
                        <td className="text-muted-foreground px-4 py-3 text-xs whitespace-nowrap tabular-nums">
                          {entry.admissionDate
                            ? formatDateDMY(entry.admissionDate)
                            : "—"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant="neutral">{entry.section}</Badge>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="border-border bg-card text-foreground inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-xs font-semibold tabular-nums">
                            <BedDouble
                              className="text-muted-foreground h-3.5 w-3.5"
                              strokeWidth={1.75}
                            />
                            <span>{entry.bed}</span>
                          </span>
                        </td>
                        <td
                          className="px-4 py-3 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              router.replace(
                                `/hc-ingreso?patientId=${encodeURIComponent(entry.patientId)}`,
                              )
                            }
                            title="Editar Historia Clínica"
                            aria-label={`Editar HC de ${entry.fullName}`}
                            className="border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.85} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <HcIngresoWorkspace
          key={activePatient ? activePatient.id : "new-hc-ingreso"}
          patient={activePatient}
          savedRecord={
            activePatient ? hcIngresoRecords[activePatient.id] : undefined
          }
          labRecords={labRecords}
          patientTasks={activePatientTasks}
          beds={beds}
          onSaveExisting={saveHcIngreso}
          onSaveNew={handleSaveNewHc}
          onClear={clearHcIngreso}
          onBackToList={handleBackToList}
          onAddPendingToPatient={addPendingToPatient}
        />
      )}
    </section>
  );
}
