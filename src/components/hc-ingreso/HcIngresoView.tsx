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
  Trash2,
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
import { ConfirmDeleteModal } from "@/components/shared/ui/ConfirmDeleteModal";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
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
    dni: draft.dniNumber.trim() || draft.hclNumber.trim() || "S/N",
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
  recoverDraft?: boolean;
  savedRecord: HcIngresoRecord | undefined;
  allPatients: Patient[];
  allHcRecords: Record<string, HcIngresoRecord>;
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

interface StoredNewHcDraft {
  record: HcIngresoRecord;
  updatedAt: string;
}

function hasMeaningfulHcDraftData(draft: HcIngresoRecord): boolean {
  const sectionTrimmed = draft.section.trim();
  const hasRealSection = Boolean(sectionTrimmed) && sectionTrimmed !== "2BE";
  return Boolean(
    draft.firstName.trim() ||
      draft.paternalLastName.trim() ||
      draft.maternalLastName.trim() ||
      draft.hclNumber.trim() ||
      draft.dniNumber.trim() ||
      draft.bedLabel.trim() ||
      hasRealSection ||
      draft.age.trim() ||
      draft.responsiblePerson.trim() ||
      draft.contactPhone.trim() ||
      draft.mainSymptoms.trim() ||
      draft.chronologicalStory.trim() ||
      draft.anamnesisExpansion.trim() ||
      draft.diagnoses.some((d) => d.diagnosis.trim()) ||
      draft.workPlan.some((w) => w.description.trim()) ||
      draft.treatments.some((t) => t.indication.trim()),
  );
}

function readStoredNewHcDraft(): StoredNewHcDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(NEW_HC_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as
      | StoredNewHcDraft
      | Partial<HcIngresoRecord>;
    const partialRecord =
      parsed && typeof parsed === "object" && "record" in parsed && parsed.record
        ? parsed.record
        : (parsed as Partial<HcIngresoRecord>);
    const record: HcIngresoRecord = {
      ...createBlankHcIngresoRecord(),
      ...partialRecord,
    };
    if (!hasMeaningfulHcDraftData(record)) return null;
    const updatedAt =
      parsed && typeof parsed === "object" && "updatedAt" in parsed && typeof parsed.updatedAt === "string"
        ? parsed.updatedAt
        : "";
    return { record, updatedAt };
  } catch {
    return null;
  }
}

function saveNewHcDraftToStorage(draft: HcIngresoRecord): void {
  if (typeof window === "undefined") return;
  try {
    if (!hasMeaningfulHcDraftData(draft)) {
      window.localStorage.removeItem(NEW_HC_DRAFT_STORAGE_KEY);
      return;
    }
    const payload: StoredNewHcDraft = {
      record: draft,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(
      NEW_HC_DRAFT_STORAGE_KEY,
      JSON.stringify(payload),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function clearNewHcDraftFromStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(NEW_HC_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

function formatDraftSummary(draft: HcIngresoRecord): string {
  const fullName = [
    draft.firstName.trim(),
    draft.paternalLastName.trim(),
    draft.maternalLastName.trim(),
  ]
    .filter(Boolean)
    .join(" ");
  const parts: string[] = [];
  if (fullName) parts.push(fullName);
  if (draft.hclNumber.trim()) parts.push(`HCL ${draft.hclNumber.trim()}`);
  if (draft.bedLabel.trim()) parts.push(draft.bedLabel.trim());
  return parts.length > 0 ? parts.join(" · ") : "Borrador sin identificación aún";
}

function formatDraftTime(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function HcIngresoWorkspace({
  patient,
  recoverDraft = false,
  savedRecord,
  allPatients,
  allHcRecords,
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
    if (!patient) {
      if (recoverDraft) {
        return readStoredNewHcDraft()?.record ?? createBlankHcIngresoRecord();
      }
      return createBlankHcIngresoRecord();
    }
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
  const [dniAutoFillNotice, setDniAutoFillNotice] = useState("");
  const [pendingDniAutoFill, setPendingDniAutoFill] = useState<{
    dni: string;
    patientName: string;
    source: HcIngresoRecord;
  } | null>(null);
  const lastAutoFilledDniRef = useRef("");
  const [createdModalInfo, setCreatedModalInfo] = useState<{
    summary: string;
  } | null>(null);

  const latestDraftRef = useRef(draft);
  latestDraftRef.current = draft;
  const hasUnsavedRef = useRef(hasUnsavedChanges);
  hasUnsavedRef.current = hasUnsavedChanges;

  useEffect(() => {
    if (!isNewMode || !hasUnsavedChanges) return;
    saveNewHcDraftToStorage(draft);
  }, [draft, hasUnsavedChanges, isNewMode]);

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

  function uppercaseHcStrings<T>(value: T, keyName?: string): T {
    if (typeof value === "string") {
      if (
        keyName === "id" ||
        keyName === "patientId" ||
        keyName === "updatedAt" ||
        /^\d{4}-\d{2}-\d{2}/.test(value)
      ) {
        return value;
      }
      return value.toUpperCase() as T;
    }
    if (Array.isArray(value)) {
      return value.map((item) => uppercaseHcStrings(item)) as T;
    }
    if (value && typeof value === "object") {
      const result: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        result[k] = uppercaseHcStrings(v, k);
      }
      return result as T;
    }
    return value;
  }

  function handleDraftChange(
    updater: (prev: HcIngresoRecord) => HcIngresoRecord,
  ) {
    setDraft((prev) => {
      let next = uppercaseHcStrings(updater(prev));

      if (
        isNewMode &&
        next.dniNumber.length === 8 &&
        next.dniNumber !== prev.dniNumber &&
        next.dniNumber !== lastAutoFilledDniRef.current
      ) {
        const dni = next.dniNumber;
        const matchedPatient = allPatients.find((p) => p.dni === dni);
        const matchedHc =
          (matchedPatient ? allHcRecords[matchedPatient.id] : undefined) ??
          Object.values(allHcRecords).find((r) => r.dniNumber === dni);

        if (matchedHc || matchedPatient) {
          lastAutoFilledDniRef.current = dni;
          const fallbackHc = matchedPatient
            ? createDefaultHcIngresoRecord(matchedPatient)
            : null;
          const source = matchedHc ?? fallbackHc;
          if (source) {
            const fullName = [
              source.firstName,
              source.paternalLastName,
              source.maternalLastName,
            ]
              .filter(Boolean)
              .join(" ")
              .trim();
            setPendingDniAutoFill({
              dni,
              patientName: fullName || `DNI ${dni}`,
              source,
            });
          }
        }
      }

      return next;
    });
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
          "Ingresa al menos el Nombre, Apellido Paterno o HCL en la tabla superior para guardar esta HCL de Ingreso.",
        );
        setActiveTab("hc");
        return;
      }
      const summary = formatDraftSummary(draft);
      const payload = buildNewPatientPayloadFromHc(draft, beds);
      clearNewHcDraftFromStorage();
      onSaveNew(draft, payload);
      setDraft(createBlankHcIngresoRecord());
      setHasUnsavedChanges(false);
      setActiveTab("hc");
      setValidationError("");
      setCreatedModalInfo({ summary });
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
      {dniAutoFillNotice ? (
        <div
          role="status"
          className="border-primary-border bg-primary-soft/70 text-primary mx-auto flex max-w-4xl items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{dniAutoFillNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setDniAutoFillNotice("")}
            className="text-primary/80 hover:text-primary cursor-pointer text-[11px] underline"
          >
            Ocultar
          </button>
        </div>
      ) : null}

      {validationError ? (
        <div
          role="alert"
          className="border-status-alert-border bg-status-alert-soft text-status-alert mx-auto flex max-w-4xl items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-xs"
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

      <Modal
        open={pendingDniAutoFill !== null}
        onClose={() => setPendingDniAutoFill(null)}
        size="md"
        title={
          <div className="text-primary flex items-center gap-2">
            <Users className="h-5 w-5 shrink-0" strokeWidth={2} />
            <span>Paciente reingresante encontrado</span>
          </div>
        }
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPendingDniAutoFill(null)}
            >
              No, llenar manualmente
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (!pendingDniAutoFill) return;
                const { dni, source } = pendingDniAutoFill;
                setDraft((prev) =>
                  uppercaseHcStrings({
                    ...prev,
                    firstName: source.firstName || prev.firstName,
                    paternalLastName:
                      source.paternalLastName || prev.paternalLastName,
                    maternalLastName:
                      source.maternalLastName || prev.maternalLastName,
                    hclNumber: source.hclNumber || prev.hclNumber,
                    age: source.age || prev.age,
                    sex: source.sex || prev.sex,
                    race: source.race || prev.race,
                    language: source.language || prev.language,
                    languageOther:
                      source.languageOther || prev.languageOther,
                    birthPlace: source.birthPlace || prev.birthPlace,
                    originPlace: source.originPlace || prev.originPlace,
                    religion: source.religion || prev.religion,
                    religionOther:
                      source.religionOther || prev.religionOther,
                    maritalStatus:
                      source.maritalStatus || prev.maritalStatus,
                    educationLevel:
                      source.educationLevel || prev.educationLevel,
                    occupation: source.occupation || prev.occupation,
                    address: source.address || prev.address,
                    responsiblePerson:
                      source.responsiblePerson || prev.responsiblePerson,
                    contactPhone: source.contactPhone || prev.contactPhone,
                    generalHistory: {
                      ...source.generalHistory,
                    },
                  }),
                );
                setDniAutoFillNotice(
                  `Se autorrellenaron los datos de filiación y antecedentes generales del DNI ${dni}.`,
                );
                setPendingDniAutoFill(null);
              }}
            >
              Sí, autorrellenar
            </Button>
          </div>
        }
      >
        <div className="space-y-2 text-sm">
          <p className="text-foreground font-medium">
            Se encontró un registro previo para{" "}
            <strong>{pendingDniAutoFill?.patientName}</strong> (DNI{" "}
            <span className="font-mono">{pendingDniAutoFill?.dni}</span>).
          </p>
          <p className="text-muted-foreground text-xs">
            ¿Deseas autorrellenar automáticamente sus{" "}
            <strong>Datos de Filiación</strong> y{" "}
            <strong>Antecedentes Generales</strong>?
          </p>
        </div>
      </Modal>

      <Modal
        open={createdModalInfo !== null}
        onClose={() => setCreatedModalInfo(null)}
        size="md"
        title={
          <div className="text-status-done flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0" strokeWidth={2} />
            <span>Nuevo HCL de ingreso creado</span>
          </div>
        }
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCreatedModalInfo(null);
                onBackToList();
              }}
            >
              Ver lista de HCL
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCreatedModalInfo(null)}
            >
              OK
            </Button>
          </div>
        }
      >
        <div className="space-y-2 text-sm">
          <p className="text-foreground font-medium">
            Se ha creado el Nuevo HCL de ingreso correctamente.
          </p>
          {createdModalInfo?.summary ? (
            <p className="border-border bg-muted/40 text-muted-foreground rounded-lg border px-3 py-2 text-xs font-semibold">
              {createdModalInfo.summary}
            </p>
          ) : null}
          <p className="text-muted-foreground text-xs">
            El formulario ha quedado limpio y listo para registrar un nuevo
            paciente.
          </p>
        </div>
      </Modal>
    </div>
  );
}

export function HcIngresoView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedPatientId = searchParams.get("patientId");
  const isNewHcMode = searchParams.get("nuevo") === "1";
  const recoverDraft = searchParams.get("recuperar") === "1";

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
  const [unsavedDraft, setUnsavedDraft] = useState<StoredNewHcDraft | null>(
    null,
  );
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
  const [deletingHcEntry, setDeletingHcEntry] = useState<{
    patientId: string;
    fullName: string;
    hcl: string;
  } | null>(null);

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
        const section = record.section?.trim() || "—";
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
    if (recoverDraft) {
      router.replace("/hc-ingreso?nuevo=1");
    }
  }

  const showWorkspace = Boolean(activePatient) || isNewHcMode;

  useEffect(() => {
    if (!showWorkspace) {
      setUnsavedDraft(readStoredNewHcDraft());
    }
  }, [showWorkspace]);

  function handleContinueUnsavedDraft() {
    router.replace("/hc-ingreso?nuevo=1&recuperar=1");
  }

  function handleConfirmDiscardDraft() {
    clearNewHcDraftFromStorage();
    setUnsavedDraft(null);
  }

  return (
    <section aria-label="Módulo de HCL de Ingreso" className="space-y-4">
      {!showWorkspace ? (
        <div className="animate-fade-up space-y-4">
          {unsavedDraft ? (
            <div className="border-primary-border bg-primary-soft/60 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-xs">
              <div className="flex min-w-0 items-center gap-3">
                <span className="bg-primary/15 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                  <Clock className="h-4 w-4" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-foreground text-xs font-bold tracking-wide uppercase">
                      Último HCL sin guardar
                    </span>
                    {formatDraftTime(unsavedDraft.updatedAt) ? (
                      <span className="text-muted-foreground text-[11px] font-medium tabular-nums">
                        · {formatDraftTime(unsavedDraft.updatedAt)}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-muted-foreground truncate text-xs font-medium">
                    {formatDraftSummary(unsavedDraft.record)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDiscardModalOpen(true)}
                  className="text-status-alert hover:bg-status-alert-soft hover:text-status-alert"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>Descartar</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleContinueUnsavedDraft}
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>Continuar editando</span>
                </Button>
              </div>
            </div>
          ) : null}

          {/* Tabla principal de HCs creadas */}
          {hcEntries.length === 0 ? (
            <Card className="p-8">
              <EmptyState
                icon={<Users className="h-7 w-7" strokeWidth={1.75} />}
                title="No hay historias clínicas creadas"
                description="Crea una nueva HCL de Ingreso para registrar al paciente y completar su historia clínica."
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
                      <th className="px-4 py-3">DNI</th>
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
                          <div className="inline-flex items-center justify-end gap-1.5">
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
                            <button
                              type="button"
                              onClick={() =>
                                setDeletingHcEntry({
                                  patientId: entry.patientId,
                                  fullName: entry.fullName,
                                  hcl: entry.hcl,
                                })
                              }
                              title="Eliminar HCL de Ingreso"
                              aria-label={`Eliminar HC de ${entry.fullName}`}
                              className="border-status-alert-border bg-status-alert-soft text-status-alert hover:bg-status-alert hover:text-status-alert-foreground inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                            </button>
                          </div>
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
          key={
            activePatient
              ? activePatient.id
              : recoverDraft
                ? "recover-hc-ingreso"
                : "new-hc-ingreso"
          }
          patient={activePatient}
          recoverDraft={recoverDraft}
          savedRecord={
            activePatient ? hcIngresoRecords[activePatient.id] : undefined
          }
          allPatients={patients}
          allHcRecords={hcIngresoRecords}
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

      <ConfirmDeleteModal
        open={isDiscardModalOpen}
        title="¿Descartar el último HCL sin guardar?"
        description="Se eliminará el borrador temporal almacenado en este navegador. Esta acción no se puede deshacer."
        confirmLabel="Sí, descartar"
        onConfirm={handleConfirmDiscardDraft}
        onCancel={() => setIsDiscardModalOpen(false)}
      />

      <ConfirmDeleteModal
        open={deletingHcEntry !== null}
        title="¿Está seguro de eliminar esta HCL de Ingreso?"
        description={
          deletingHcEntry
            ? `Se eliminará la HCL de Ingreso de "${deletingHcEntry.fullName}" (HCL ${deletingHcEntry.hcl}). Esta acción no se puede deshacer.`
            : "Esta acción no se puede deshacer."
        }
        onConfirm={() => {
          if (deletingHcEntry) {
            clearHcIngreso(deletingHcEntry.patientId);
          }
        }}
        onCancel={() => setDeletingHcEntry(null)}
      />
    </section>
  );
}
