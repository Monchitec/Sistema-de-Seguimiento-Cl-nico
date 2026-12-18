"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  BedDouble,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileDown,
  FileText,
  FlaskConical,
  Lock,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Trash2,
  User,
  Users,
  X,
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
  buildAdmissionNoteFromHc,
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
  initialTab?: ActiveHcTab;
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
  onSelectPatient: (patientId: string) => void;
  onStartNewHc: () => void;
  onDeleteCurrentHc: (patientId: string, dni: string) => void;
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
  if (draft.dniNumber.trim()) parts.push(`DNI ${draft.dniNumber.trim()}`);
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
  initialTab = "hc",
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
  onSelectPatient,
  onStartNewHc,
  onDeleteCurrentHc,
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
    const base = {
      ...savedRecord,
      firstName: savedRecord.firstName ?? patient.firstName ?? "",
      paternalLastName:
        savedRecord.paternalLastName ?? patient.paternalLastName ?? "",
      maternalLastName:
        savedRecord.maternalLastName ?? patient.maternalLastName ?? "",
    };
    if (initialTab === "nota") {
      const n = base.admissionNote;
      const isNoteEmpty =
        !n.medicalHistory.trim() &&
        !n.surgicalHistory.trim() &&
        !n.story.trim() &&
        !n.diagnosesSummary.trim() &&
        !n.planSummary.trim() &&
        !n.rpSummary.trim();
      if (isNoteEmpty) {
        return {
          ...base,
          admissionNote: buildAdmissionNoteFromHc(base),
        };
      }
    }
    return base;
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveHcTab>(
    patient ? initialTab : "hc",
  );
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDeleteHcModalOpen, setIsDeleteHcModalOpen] = useState(false);
  const [isNotaLockedAlertOpen, setIsNotaLockedAlertOpen] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [highlightIdentityFields, setHighlightIdentityFields] = useState(false);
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

  const isPatientDischarged = Boolean(
    patient?.status === "discharged" ||
      (draft.dniNumber.trim() &&
        allPatients.some(
          (p) =>
            p.dni === draft.dniNumber.trim() && p.status === "discharged",
        )),
  );

  function handleDraftChange(
    updater: (prev: HcIngresoRecord) => HcIngresoRecord,
  ) {
    if (isPatientDischarged) return;
    const activeEl =
      typeof document !== "undefined" ? document.activeElement : null;
    const isTextControl =
      activeEl instanceof HTMLTextAreaElement ||
      (activeEl instanceof HTMLInputElement &&
        (activeEl.type === "text" ||
          activeEl.type === "search" ||
          activeEl.type === ""));
    const selStart = isTextControl ? activeEl.selectionStart : null;
    const selEnd = isTextControl ? activeEl.selectionEnd : null;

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

      if (
        highlightIdentityFields &&
        next.dniNumber.trim() &&
        next.paternalLastName.trim() &&
        next.maternalLastName.trim() &&
        next.firstName.trim()
      ) {
        setHighlightIdentityFields(false);
      }
      return next;
    });
    if (isTextControl && selStart !== null && selEnd !== null) {
      requestAnimationFrame(() => {
        if (document.activeElement === activeEl) {
          try {
            activeEl.setSelectionRange(selStart, selEnd);
          } catch {
            // Ignore for inputs that do not support selection
          }
        }
      });
    }
    setHasUnsavedChanges(true);
    if (validationError) setValidationError("");
  }

  function handleSave() {
    if (isNewMode) {
      const hasIdentity =
        Boolean(draft.dniNumber.trim()) &&
        Boolean(draft.paternalLastName.trim()) &&
        Boolean(draft.maternalLastName.trim()) &&
        Boolean(draft.firstName.trim());
      if (!hasIdentity) {
        setHighlightIdentityFields(true);
        setActiveTab("hc");
        const firstMissingId = !draft.dniNumber.trim()
          ? "hc-id-paternal"
          : !draft.paternalLastName.trim()
            ? "hc-id-paternal"
            : !draft.maternalLastName.trim()
              ? "hc-id-maternal"
              : "hc-id-firstname";
        setTimeout(() => {
          const el = document.getElementById(firstMissingId);
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
          el?.focus();
        }, 50);
        return;
      }
      setHighlightIdentityFields(false);
      const payload = buildNewPatientPayloadFromHc(draft, beds);
      clearNewHcDraftFromStorage();
      onSaveNew(draft, payload);
      setHasUnsavedChanges(false);
      setValidationError("");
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

  const isNotaUnlocked = !isNewMode;

  // Búsqueda dinámica de pacientes dentro del folder
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isChangingPatient, setIsChangingPatient] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
        setIsChangingPatient(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allPatients.map((p) => {
      const rec = allHcRecords[p.id];
      const fullName = getPatientFullName(p);
      return {
        patient: p,
        fullName,
        dni: rec?.dniNumber?.trim() || p.dni || "S/N",
        bed: rec?.bedLabel?.trim() || p.bedNumber || "Sin cama",
        hasHc: Boolean(rec),
      };
    });
    if (!q) return list.slice(0, 12);
    return list
      .filter(
        (item) =>
          item.fullName.toLowerCase().includes(q) ||
          item.dni.toLowerCase().includes(q) ||
          item.bed.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [allPatients, allHcRecords, searchQuery]);

  function handleSelectFolderTab(tab: "hc" | "nota") {
    if (tab === "nota" && !isNotaUnlocked) {
      setIsNotaLockedAlertOpen(true);
      return;
    }
    setValidationError("");
    if (tab === "nota") {
      setDraft((prev) => {
        const n = prev.admissionNote;
        const isNoteEmpty =
          !n.medicalHistory.trim() &&
          !n.surgicalHistory.trim() &&
          !n.story.trim() &&
          !n.diagnosesSummary.trim() &&
          !n.planSummary.trim() &&
          !n.rpSummary.trim();
        if (!isNoteEmpty) return prev;
        return {
          ...prev,
          admissionNote: buildAdmissionNoteFromHc(prev),
        };
      });
    }
    setActiveTab(tab);
  }

  return (
    <div className="pb-8">
      <div className="clinical-folder-wrapper">
        {/* Pestañas estilo carpeta clínica: HCL de Ingreso | Nota de Ingreso */}
        <div
          className="clinical-folder-tabs"
          role="tablist"
          aria-label="HCL de Ingreso y Nota de Ingreso"
        >
          <svg
            width="0"
            height="0"
            aria-hidden="true"
            className="pointer-events-none absolute"
          >
            <defs>
              <linearGradient
                id="hc-main-tab-active-grad"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="var(--tab-active-top)" />
                <stop offset="52%" stopColor="var(--tab-active-mid)" />
                <stop offset="100%" stopColor="var(--tab-active-bot)" />
              </linearGradient>
              <linearGradient
                id="hc-main-tab-inactive-grad"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="var(--tab-inactive-top)" />
                <stop offset="100%" stopColor="var(--tab-inactive-bot)" />
              </linearGradient>
            </defs>
          </svg>

          {(
            [
              { key: "hc" as const, label: "HCL de Ingreso" },
              { key: "nota" as const, label: "Nota de Ingreso" },
            ] as const
          ).map((tab, index) => {
            const isActive = activeTab === tab.key;
            const isFirst = index === 0;
            const isLocked = tab.key === "nota" && !isNotaUnlocked;
            const zIndex = isActive ? 4 : 2;
            const fillUrl = isActive
              ? "url(#hc-main-tab-active-grad)"
              : "url(#hc-main-tab-inactive-grad)";

            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-disabled={isLocked}
                title={
                  isLocked
                    ? "Guarda primero la HCL de Ingreso para habilitar la Nota de Ingreso"
                    : tab.label
                }
                onClick={() => handleSelectFolderTab(tab.key)}
                style={{ zIndex }}
                className={cn(
                  "clinical-folder-tab-btn",
                  isActive ? "is-active" : "is-inactive",
                  !isFirst && "clinical-folder-tab-side",
                  isLocked && "opacity-70",
                )}
              >
                {isFirst ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 52"
                    preserveAspectRatio="none"
                    className="h-full w-3.5 shrink-0 sm:w-4"
                  >
                    <path
                      d="M16 0.5 L12 0.5 Q0.5 0.5 0.5 12 L0.5 52 L16 52 Z"
                      fill={fillUrl}
                    />
                    {!isActive ? (
                      <path
                        d="M0.5 52 L0.5 12 Q0.5 0.5 12 0.5 L16 0.5"
                        fill="none"
                        stroke="var(--tab-inactive-border)"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                      />
                    ) : null}
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 26 52"
                    preserveAspectRatio="none"
                    className="h-full w-5 shrink-0 sm:w-[26px]"
                  >
                    <path
                      d="M0 52 Q4 51 7 44 L16 11 Q19 0.5 26 0.5 L26 52 Z"
                      fill={fillUrl}
                    />
                    {!isActive ? (
                      <path
                        d="M0 51.5 Q4 50.5 7 44 L16 11 Q19 0.5 26 0.5"
                        fill="none"
                        stroke="var(--tab-inactive-border)"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                      />
                    ) : null}
                  </svg>
                )}

                <span className="clinical-folder-tab-center">
                  {isFirst ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 28 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className={
                        isActive
                          ? "h-5 w-6 shrink-0 sm:h-6 sm:w-7"
                          : "h-4 w-5 shrink-0 sm:h-5 sm:w-6"
                      }
                    >
                      <path
                        d="M2.5 5.5C2.5 3.84315 3.84315 2.5 5.5 2.5H10.1716C10.9672 2.5 11.7303 2.81607 12.2929 3.37868L13.7071 4.79289C14.2697 5.3555 15.0328 5.67157 15.8284 5.67157H22.5C24.1569 5.67157 25.5 7.01472 25.5 8.67157V18.5C25.5 20.1569 24.1569 21.5 22.5 21.5H5.5C3.84315 21.5 2.5 20.1569 2.5 18.5V5.5Z"
                        fill={isActive ? "currentColor" : "var(--primary)"}
                      />
                      <path
                        d="M14 10V17.2M10.4 13.6H17.6"
                        stroke={isActive ? "var(--primary)" : "var(--card)"}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : isLocked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  ) : null}

                  <span
                    className={
                      isActive
                        ? "text-sm font-bold tracking-wide sm:text-base"
                        : undefined
                    }
                  >
                    {tab.label}
                  </span>
                </span>

                <svg
                  aria-hidden="true"
                  viewBox="0 0 26 52"
                  preserveAspectRatio="none"
                  className="h-full w-5 shrink-0 sm:w-[26px]"
                >
                  <path
                    d="M0 0.5 Q7 0.5 10 11 L19 44 Q22 51 26 52 L0 52 Z"
                    fill={fillUrl}
                  />
                  {!isActive ? (
                    <path
                      d="M0 0.5 Q7 0.5 10 11 L19 44 Q22 51 26 51.5"
                      fill="none"
                      stroke="var(--tab-inactive-border)"
                      strokeWidth="1"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null}
                </svg>
              </button>
            );
          })}
        </div>

        <div className="clinical-folder-frame">
          <div className="clinical-folder-body">
            {/* Barra superior dentro del folder: búsqueda dinámica + acciones */}
            <div className="border-border flex flex-col gap-3 border-b p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                {patient && !isChangingPatient ? (
                  <div className="border-primary-border bg-primary-soft/45 flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border px-3 py-1.5 sm:max-w-lg">
                    <div className="flex min-w-0 items-center gap-2">
                      <User
                        className="text-primary h-4 w-4 shrink-0"
                        strokeWidth={2}
                      />
                      <span className="text-foreground truncate text-xs font-bold sm:text-sm">
                        {getPatientFullName(patient)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsChangingPatient(true);
                        setIsSearchOpen(true);
                      }}
                      className="border-primary-border bg-card text-primary hover:bg-primary hover:text-primary-foreground inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Cambiar</span>
                    </button>
                  </div>
                ) : (
                  <div ref={searchBoxRef} className="relative w-full sm:max-w-md">
                    <Search
                      className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                      strokeWidth={1.75}
                    />
                    <Input
                      autoFocus={isChangingPatient}
                      type="text"
                      value={searchQuery}
                      onFocus={() => setIsSearchOpen(true)}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setIsSearchOpen(true);
                      }}
                      placeholder="Buscar paciente por DNI, Nombre, Apellido o Cama..."
                      aria-label="Buscar paciente en HCL y Nota de Ingreso"
                      className="py-1.5 pr-8 pl-9 text-xs sm:py-2 sm:text-sm"
                    />
                    {searchQuery || isChangingPatient ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          if (isChangingPatient) {
                            setIsChangingPatient(false);
                            setIsSearchOpen(false);
                          }
                        }}
                        aria-label="Cerrar búsqueda"
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer p-1"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    ) : null}

                    {isSearchOpen ? (
                      <div className="border-border bg-card absolute top-full right-0 left-0 z-30 mt-1.5 max-h-72 overflow-y-auto rounded-xl border p-1.5 shadow-xl">
                        {searchResults.length === 0 ? (
                          <p className="text-muted-foreground px-3 py-4 text-center text-xs">
                            No se encontraron pacientes.
                          </p>
                        ) : (
                          searchResults.map((item) => {
                            const isCurrent = patient?.id === item.patient.id;
                            return (
                              <button
                                key={item.patient.id}
                                type="button"
                                onClick={() => {
                                  setIsSearchOpen(false);
                                  setIsChangingPatient(false);
                                  setSearchQuery("");
                                  onSelectPatient(item.patient.id);
                                }}
                                className={cn(
                                  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                                  isCurrent
                                    ? "bg-primary-soft text-primary"
                                    : "hover:bg-muted/60 text-foreground",
                                )}
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold">
                                    {item.fullName}
                                  </p>
                                  <p className="text-muted-foreground mt-0.5 flex items-center gap-2 font-mono text-[11px]">
                                    <span>DNI {item.dni}</span>
                                    {item.hasHc ? (
                                      <span className="text-status-done font-sans font-semibold">
                                        · HCL guardado
                                      </span>
                                    ) : null}
                                  </p>
                                </div>
                                <Badge variant={isCurrent ? "primary" : "neutral"}>
                                  {item.bed}
                                </Badge>
                              </button>
                            );
                          })
                        )}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenPreview}
                >
                  <Printer className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span className="hidden sm:inline">Imprimir</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={isPatientDischarged}
                  onClick={handleSave}
                >
                  <Save className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Guardar</span>
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={onStartNewHc}
                  title="Crear una nueva Historia Clínica en blanco"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                  <span>Nuevo HCL</span>
                </Button>

                {patient ? (
                  <button
                    type="button"
                    onClick={() => setIsDeleteHcModalOpen(true)}
                    title="Eliminar HCL y paciente"
                    aria-label="Eliminar HCL y paciente"
                    className="border-status-alert-border bg-status-alert-soft text-status-alert hover:bg-status-alert hover:text-status-alert-foreground inline-flex h-8 cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-semibold transition-colors"
                  >
                    Eliminar
                  </button>
                ) : null}
              </div>
            </div>

            {/* Contenido del sistema HCL / Nota de Ingreso debajo de la búsqueda dinámica */}
            <div className="space-y-4 p-3 sm:p-5">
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

              <div className="relative mx-auto max-w-4xl">
                {isPatientDischarged ? (
                  <div
                    role="status"
                    aria-label="Historia clínica bloqueada por alta"
                    className="pointer-events-none absolute top-5 right-6 z-10 -rotate-[10deg] select-none rounded-lg border-4 border-red-600 bg-transparent px-5 py-2.5 text-center shadow-none"
                  >
                    <span className="block text-xl leading-none font-black tracking-[0.22em] text-red-600 uppercase">
                      BLOQUEADO
                    </span>
                    <span className="mt-1 block text-[11px] leading-none font-extrabold tracking-[0.18em] text-red-600 uppercase">
                      PACIENTE DE ALTA
                    </span>
                  </div>
                ) : null}

                <div
                  className={cn(
                    isPatientDischarged &&
                      "pointer-events-none grayscale opacity-75 select-none",
                  )}
                >
                  {activeTab === "hc" ? (
                    <fieldset disabled={isPatientDischarged} className="contents">
                      <HcIngresoForm
                        patient={patient}
                        record={draft}
                        labRecords={labRecords}
                        latestLabOptions={latestLabOptions}
                        patientTasks={patientTasks}
                        onChange={handleDraftChange}
                        highlightIdentityFields={highlightIdentityFields}
                        onAddPendingToPatient={onAddPendingToPatient}
                      />
                    </fieldset>
                  ) : (
                    <fieldset disabled={isPatientDischarged} className="contents">
                      <HcAdmissionNoteForm
                        record={draft}
                        onChange={handleDraftChange}
                        onExportWord={handleQuickExportWord}
                        onOpenPreview={handleOpenPreview}
                        isExportingWord={isExportingWord}
                      />
                    </fieldset>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isNotaLockedAlertOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Nota de Ingreso bloqueada"
          onClick={() => setIsNotaLockedAlertOpen(false)}
          className="animate-in fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px] duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="border-border bg-card animate-in zoom-in-95 w-full max-w-[320px] rounded-2xl border p-5 text-center shadow-xl duration-200"
          >
            <div className="text-primary mx-auto mb-2 flex h-10 w-10 items-center justify-center">
              <AlertCircle className="h-8 w-8" strokeWidth={2} />
            </div>
            <p className="text-foreground text-sm font-bold">
              Nota de Ingreso
            </p>
            <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed">
              Necesita primero registrar un HCL de Ingreso.
            </p>
            <Button
              variant="primary"
              size="sm"
              autoFocus
              onClick={() => setIsNotaLockedAlertOpen(false)}
              className="mt-4 px-5"
            >
              Entendido
            </Button>
          </div>
        </div>
      ) : null}

      <ConfirmDeleteModal
        open={isDeleteHcModalOpen && patient !== null}
        title="¿Está seguro de eliminar esta HCL de Ingreso?"
        description={
          patient
            ? `Se eliminará la HCL de Ingreso de "${getPatientFullName(patient)}" (DNI ${draft.dniNumber.trim() || patient.dni || "S/N"}). Si el paciente figura en Lista de Pacientes con este DNI, también se eliminará junto con su lista de pendientes. Esta acción no se puede deshacer.`
            : "Esta acción no se puede deshacer."
        }
        confirmLabel="Sí, eliminar"
        onConfirm={() => {
          if (patient) {
            onDeleteCurrentHc(
              patient.id,
              draft.dniNumber.trim() || patient.dni || "",
            );
          }
        }}
        onCancel={() => setIsDeleteHcModalOpen(false)}
      />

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
  const requestedTab: ActiveHcTab =
    searchParams.get("tab") === "nota" ? "nota" : "hc";
  const [listTab, setListTab] = useState<ActiveHcTab>("hc");

  const {
    yearPatients: patients,
    tasks,
    labRecords,
    beds,
    hcIngresoRecords,
    saveHcIngreso,
    clearHcIngreso,
    addPatient,
    deletePatient,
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

  function handleDeleteHcAndPatient(patientId: string, dni: string) {
    const cleanDni = dni.trim();
    const matchedIds = new Set<string>([patientId]);
    if (cleanDni) {
      for (const p of patients) {
        if (p.dni.trim() === cleanDni) {
          matchedIds.add(p.id);
        }
      }
    }
    for (const id of matchedIds) {
      clearHcIngreso(id);
      deletePatient(id);
    }
    router.replace("/hc-ingreso");
  }

  function handleSaveNewHc(
    record: HcIngresoRecord,
    payload: NewPatientPayload,
  ) {
    const newPatientId = addPatient(payload);
    for (const item of record.workPlan) {
      if (item.syncedToPending && item.description.trim()) {
        addPendingToPatient(
          newPatientId,
          item.description.trim(),
          item.date || getTodayIsoDate(),
        );
      }
    }
    const savedRecord: HcIngresoRecord = {
      ...record,
      patientId: newPatientId,
      bedLabel: payload.bedNumber,
    };
    saveHcIngreso({
      ...savedRecord,
      admissionNote: buildAdmissionNoteFromHc(savedRecord),
    });
    router.replace(`/hc-ingreso?patientId=${newPatientId}`);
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
      {!activePatient && unsavedDraft && !recoverDraft ? (
        <div className="border-primary-border bg-primary-soft/60 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-xs">
          <div className="flex min-w-0 items-center gap-3">
            <span className="bg-primary/15 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Clock className="h-4 w-4" strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-foreground text-xs font-bold tracking-wide uppercase">
                  Último borrador sin guardar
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

      <HcIngresoWorkspace
        key={
          activePatient
            ? `${activePatient.id}-${requestedTab}`
            : recoverDraft
              ? "recover-hc-ingreso"
              : "new-hc-ingreso"
        }
        patient={activePatient}
        recoverDraft={recoverDraft}
        initialTab={requestedTab}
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
        onSelectPatient={(patientId) =>
          router.replace(`/hc-ingreso?patientId=${encodeURIComponent(patientId)}`)
        }
        onStartNewHc={handleStartNewHc}
        onDeleteCurrentHc={handleDeleteHcAndPatient}
        onAddPendingToPatient={addPendingToPatient}
      />

      <ConfirmDeleteModal
        open={isDiscardModalOpen}
        title="¿Descartar el Último borrador sin guardar?"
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
