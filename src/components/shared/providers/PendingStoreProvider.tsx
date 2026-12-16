"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import {
  clearAllAttachmentBlobs,
  deleteAttachmentBlob,
  deleteAttachmentBlobs,
} from "@/lib/attachmentStorage";
import {
  formatClockTime,
  formatDateDMY,
  formatTimestampLabel,
  getTodayIsoDate,
} from "@/lib/dates";
import { sanitizeReportHtml } from "@/lib/sanitizeHtml";
import type { AppStoreState } from "@/lib/seedData";
import { INITIAL_SEED_DATA } from "@/lib/seedData";
import { loadAppStoreState, saveAppStoreState } from "@/lib/storage";
import {
  toggleCompletedStep,
  toggleInProgressStep,
  togglePendingStep,
} from "@/lib/workflow";
import type { EpicrisisRecord } from "@/types/epicrisis";
import type { FamilyContactRecord, FamilyNotifyStatus } from "@/types/family";
import {
  createDefaultHcIngresoRecord,
  type HcIngresoRecord,
} from "@/types/hcIngreso";
import type { LabRecord, NewLabRecordPayload } from "@/types/lab";
import type {
  HospitalBed,
  MaritalStatus,
  Patient,
  PatientRace,
  PatientSex,
  PatientSide,
} from "@/types/patient";
import type {
  PendingAttachment,
  PendingStatus,
  PendingTask,
  TaskStatusNote,
} from "@/types/pending";
import type { ClinicalReport } from "@/types/report";

export interface NewPatientPayload {
  dni: string;
  firstName: string;
  paternalLastName: string;
  maternalLastName: string;
  bedNumber: string;
  phone?: string;
  side?: PatientSide;
  admissionDate?: string;
  birthDate?: string;
  race?: PatientRace;
  occupation?: string;
  maritalStatus?: MaritalStatus;
  address?: string;
  sex?: PatientSex;
  drugAllergies?: string;
  admissionNote?: string;
  hasDiabeticFoot?: boolean;
}

function normalizePatientPayload(
  patientData: NewPatientPayload,
): Omit<Patient, "id" | "attachments"> {
  return {
    dni: patientData.dni.trim(),
    firstName: patientData.firstName.trim(),
    paternalLastName: patientData.paternalLastName.trim(),
    maternalLastName: patientData.maternalLastName.trim(),
    bedNumber: patientData.bedNumber.trim(),
    phone: patientData.phone?.trim() || undefined,
    side: patientData.side,
    admissionDate: patientData.admissionDate?.trim() || undefined,
    birthDate: patientData.birthDate?.trim() || undefined,
    race: patientData.race,
    occupation: patientData.occupation?.trim() || undefined,
    maritalStatus: patientData.maritalStatus,
    address: patientData.address?.trim() || undefined,
    sex: patientData.sex,
    admissionNote: patientData.admissionNote?.trim() || undefined,
  };
}

export interface PendingStoreContextValue {
  patients: Patient[];
  yearPatients: Patient[];
  admissionYearFilter: string;
  setAdmissionYearFilter: (year: string) => void;
  availableAdmissionYears: string[];
  tasks: PendingTask[];
  familyRecords: Record<string, FamilyContactRecord>;
  reports: ClinicalReport[];
  labRecords: LabRecord[];
  epicrisisRecords: Record<string, EpicrisisRecord>;
  hcIngresoRecords: Record<string, HcIngresoRecord>;
  beds: HospitalBed[];
  addPendingToPatient: (
    patientId: string,
    title: string,
    scheduledDate: string,
    attachments?: PendingAttachment[],
  ) => void;
  addAttachmentsToTask: (
    taskId: string,
    attachments: PendingAttachment[],
  ) => void;
  removeAttachmentFromTask: (taskId: string, attachmentId: string) => void;
  updateTaskStatusNote: (
    taskId: string,
    status: PendingStatus,
    note: string,
  ) => void;
  updateAttachmentNote: (
    patientId: string,
    taskId: string | null,
    attachmentId: string,
    note: string,
  ) => void;
  addPatient: (patient: NewPatientPayload) => string;
  addPatientAndPending: (
    patient: NewPatientPayload,
    title: string,
    scheduledDate: string,
  ) => string;
  updatePatient: (patientId: string, patient: NewPatientPayload) => void;
  deletePatient: (patientId: string) => void;
  addAttachmentsToPatient: (
    patientId: string,
    attachments: PendingAttachment[],
  ) => void;
  removeAttachmentFromPatient: (
    patientId: string,
    attachmentId: string,
  ) => void;
  updatePatientSide: (patientId: string, side: PatientSide | undefined) => void;
  dischargePatient: (patientId: string, dischargeDate: string) => void;
  readmitPatient: (
    patientId: string,
    bedNumber: string,
    side: PatientSide,
  ) => void;
  deletePending: (taskId: string) => void;
  updatePending: (
    taskId: string,
    updates: { title: string; scheduledDate: string },
  ) => void;
  handleTogglePendingStep: (taskId: string) => void;
  handleToggleInProgressStep: (taskId: string) => void;
  handleToggleCompletedStep: (taskId: string) => void;
  setFamilyStatus: (patientId: string, status: FamilyNotifyStatus) => void;
  updateFamilyNote: (patientId: string, note: string) => void;
  addReport: (payload: {
    patientId?: string;
    date: string;
    contentHtml: string;
  }) => void;
  updateReport: (
    reportId: string,
    payload: { patientId?: string; date: string; contentHtml: string },
  ) => void;
  deleteReport: (reportId: string) => void;
  addLabRecord: (payload: NewLabRecordPayload) => string;
  updateLabRecord: (
    recordId: string,
    payload: Omit<NewLabRecordPayload, "patientId">,
  ) => void;
  deleteLabRecord: (recordId: string) => void;
  saveEpicrisis: (record: EpicrisisRecord) => void;
  clearEpicrisis: (patientId: string) => void;
  saveHcIngreso: (record: HcIngresoRecord) => void;
  clearHcIngreso: (patientId: string) => void;
  addBed: (bedLabel: string, side: PatientSide) => void;
  removeBed: (bedId: string) => void;
  resetDemoData: () => void;
}

const PendingStoreContext = createContext<PendingStoreContextValue | null>(
  null,
);

let cachedStore: AppStoreState | null = null;
const storeListeners = new Set<() => void>();

function getClientStoreSnapshot(): AppStoreState {
  if (cachedStore === null) {
    cachedStore = loadAppStoreState();
  }
  return cachedStore;
}

function getServerStoreSnapshot(): AppStoreState {
  return INITIAL_SEED_DATA;
}

function subscribeStore(listener: () => void): () => void {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

function updateAppStore(updater: (prev: AppStoreState) => AppStoreState): void {
  const prev = getClientStoreSnapshot();
  const next = updater(prev);
  cachedStore = next;
  saveAppStoreState(next);
  storeListeners.forEach((listener) => listener());
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function PendingStoreProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(
    subscribeStore,
    getClientStoreSnapshot,
    getServerStoreSnapshot,
  );
  const [selectedAdmissionYear, setSelectedAdmissionYear] = useState<
    string | null
  >(null);

  const availableAdmissionYears = useMemo(() => {
    const years = new Set<string>();
    for (const patient of state.patients) {
      const year = patient.admissionDate?.slice(0, 4);
      if (year && /^\d{4}$/.test(year)) {
        years.add(year);
      }
    }
    if (
      selectedAdmissionYear &&
      selectedAdmissionYear !== "all" &&
      /^\d{4}$/.test(selectedAdmissionYear)
    ) {
      years.add(selectedAdmissionYear);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [state.patients, selectedAdmissionYear]);

  const admissionYearFilter =
    selectedAdmissionYear ?? availableAdmissionYears[0] ?? "all";

  const yearPatients = useMemo(() => {
    if (admissionYearFilter === "all") return state.patients;
    return state.patients.filter(
      (patient) => patient.admissionDate?.slice(0, 4) === admissionYearFilter,
    );
  }, [state.patients, admissionYearFilter]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      Object.keys(state.hcIngresoRecords ?? {}).length === 0 &&
      !window.localStorage.getItem("ssc:hc-template-seeded-v2") &&
      INITIAL_SEED_DATA.hcIngresoRecords &&
      Object.keys(INITIAL_SEED_DATA.hcIngresoRecords).length > 0
    ) {
      window.localStorage.setItem("ssc:hc-template-seeded-v2", "1");
      updateAppStore((prev) => ({
        ...prev,
        hcIngresoRecords: INITIAL_SEED_DATA.hcIngresoRecords,
      }));
    }
  }, [state.hcIngresoRecords]);

  const addPendingToPatient = useCallback(
    (
      patientId: string,
      title: string,
      scheduledDate: string,
      attachments?: PendingAttachment[],
    ) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;
      const newTask: PendingTask = {
        id: createId("t"),
        patientId,
        title: cleanTitle,
        scheduledDate,
        status: "pending",
        attachments: attachments?.length ? attachments : undefined,
      };
      updateAppStore((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
    },
    [],
  );

  const addAttachmentsToTask = useCallback(
    (taskId: string, attachments: PendingAttachment[]) => {
      if (attachments.length === 0) return;
      updateAppStore((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const existing = task.attachments ?? [];
          return {
            ...task,
            attachments: [...existing, ...attachments],
          };
        }),
      }));
    },
    [],
  );

  const removeAttachmentFromTask = useCallback(
    (taskId: string, attachmentId: string) => {
      void deleteAttachmentBlob(attachmentId);
      updateAppStore((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId || !task.attachments) return task;
          const remaining = task.attachments.filter(
            (att) => att.id !== attachmentId,
          );
          return {
            ...task,
            attachments: remaining.length > 0 ? remaining : undefined,
          };
        }),
      }));
    },
    [],
  );

  const updateTaskStatusNote = useCallback(
    (taskId: string, status: PendingStatus, note: string) => {
      const cleanNote = note.trim();
      const now = new Date();
      const timestamp = `${formatDateDMY(getTodayIsoDate())} · ${formatClockTime(now)}`;

      updateAppStore((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const nextNotes: Partial<
            Record<PendingStatus, TaskStatusNote | string>
          > = {
            ...(task.statusNotes ?? {}),
          };
          if (cleanNote) {
            nextNotes[status] = {
              text: cleanNote,
              updatedAt: timestamp,
            };
          } else {
            delete nextNotes[status];
          }
          const hasAny = Object.keys(nextNotes).length > 0;
          return {
            ...task,
            statusNotes: hasAny ? nextNotes : undefined,
          };
        }),
      }));
    },
    [],
  );

  const updateAttachmentNote = useCallback(
    (
      patientId: string,
      taskId: string | null,
      attachmentId: string,
      note: string,
    ) => {
      const cleanNote = note.trim();
      const now = new Date();
      const timestamp = `${formatDateDMY(getTodayIsoDate())} · ${formatClockTime(now)}`;

      const patchAttachment = (att: PendingAttachment): PendingAttachment => {
        if (att.id !== attachmentId) return att;
        if (!cleanNote) {
          return {
            ...att,
            reportNote: undefined,
            reportNoteUpdatedAt: undefined,
          };
        }
        return {
          ...att,
          reportNote: cleanNote,
          reportNoteUpdatedAt: timestamp,
        };
      };

      updateAppStore((prev) => {
        if (taskId) {
          return {
            ...prev,
            tasks: prev.tasks.map((task) =>
              task.id === taskId && task.attachments
                ? {
                    ...task,
                    attachments: task.attachments.map(patchAttachment),
                  }
                : task,
            ),
          };
        }

        return {
          ...prev,
          patients: prev.patients.map((patient) =>
            patient.id === patientId && patient.attachments
              ? {
                  ...patient,
                  attachments: patient.attachments.map(patchAttachment),
                }
              : patient,
          ),
        };
      });
    },
    [],
  );

  const addPatient = useCallback((patientData: NewPatientPayload): string => {
    const patientId = createId("p");
    const newPatient: Patient = {
      id: patientId,
      ...normalizePatientPayload(patientData),
    };

    updateAppStore((prev) => {
      const nextHcRecords = patientData.hasDiabeticFoot
        ? {
            ...prev.hcIngresoRecords,
            [patientId]: {
              ...createDefaultHcIngresoRecord(newPatient),
              diagnoses: [
                {
                  id: createId("hc-dx"),
                  diagnosis: "PIE DIABÉTICO",
                  cie10: "E11.621",
                },
              ],
            },
          }
        : prev.hcIngresoRecords;

      return {
        ...prev,
        patients: [newPatient, ...prev.patients],
        hcIngresoRecords: nextHcRecords,
        familyRecords: {
          ...prev.familyRecords,
          [patientId]: {
            patientId,
            status: "unregistered",
          },
        },
      };
    });
    return patientId;
  }, []);

  const addPatientAndPending = useCallback(
    (
      patientData: NewPatientPayload,
      title: string,
      scheduledDate: string,
    ): string => {
      const patientId = createId("p");
      const newPatient: Patient = {
        id: patientId,
        ...normalizePatientPayload(patientData),
      };
      const cleanTitle = title.trim();
      const newTask: PendingTask | null = cleanTitle
        ? {
            id: createId("t"),
            patientId,
            title: cleanTitle,
            scheduledDate,
            status: "pending",
          }
        : null;

      updateAppStore((prev) => {
        const nextHcRecords = patientData.hasDiabeticFoot
          ? {
              ...prev.hcIngresoRecords,
              [patientId]: {
                ...createDefaultHcIngresoRecord(newPatient),
                diagnoses: [
                  {
                    id: createId("hc-dx"),
                    diagnosis: "PIE DIABÉTICO",
                    cie10: "E11.621",
                  },
                ],
              },
            }
          : prev.hcIngresoRecords;

        return {
          ...prev,
          patients: [newPatient, ...prev.patients],
          tasks: newTask ? [newTask, ...prev.tasks] : prev.tasks,
          hcIngresoRecords: nextHcRecords,
          familyRecords: {
            ...prev.familyRecords,
            [patientId]: {
              patientId,
              status: "unregistered",
            },
          },
        };
      });
      return patientId;
    },
    [],
  );

  const updatePatient = useCallback(
    (patientId: string, patientData: NewPatientPayload) => {
      const normalized = normalizePatientPayload(patientData);
      updateAppStore((prev) => ({
        ...prev,
        patients: prev.patients.map((patient) =>
          patient.id === patientId
            ? {
                ...patient,
                ...normalized,
              }
            : patient,
        ),
      }));
    },
    [],
  );

  const deletePatient = useCallback((patientId: string) => {
    const current = getClientStoreSnapshot();
    const targetPatient = current.patients.find((p) => p.id === patientId);
    const patientBlobIds =
      targetPatient?.attachments?.map((att) => att.id) ?? [];
    const taskBlobIds = current.tasks
      .filter((task) => task.patientId === patientId)
      .flatMap((task) => task.attachments?.map((att) => att.id) ?? []);
    const allBlobIds = [...patientBlobIds, ...taskBlobIds];
    if (allBlobIds.length > 0) {
      void deleteAttachmentBlobs(allBlobIds);
    }

    updateAppStore((prev) => {
      const nextFamilyRecords = { ...prev.familyRecords };
      delete nextFamilyRecords[patientId];
      const nextEpicrisisRecords = { ...prev.epicrisisRecords };
      delete nextEpicrisisRecords[patientId];
      const nextHcIngresoRecords = { ...(prev.hcIngresoRecords ?? {}) };
      delete nextHcIngresoRecords[patientId];
      return {
        ...prev,
        patients: prev.patients.filter((p) => p.id !== patientId),
        tasks: prev.tasks.filter((t) => t.patientId !== patientId),
        familyRecords: nextFamilyRecords,
        reports: prev.reports.filter((r) => r.patientId !== patientId),
        labRecords: prev.labRecords.filter((l) => l.patientId !== patientId),
        epicrisisRecords: nextEpicrisisRecords,
        hcIngresoRecords: nextHcIngresoRecords,
      };
    });
  }, []);

  const addAttachmentsToPatient = useCallback(
    (patientId: string, attachments: PendingAttachment[]) => {
      if (attachments.length === 0) return;
      updateAppStore((prev) => ({
        ...prev,
        patients: prev.patients.map((patient) => {
          if (patient.id !== patientId) return patient;
          const existing = patient.attachments ?? [];
          return {
            ...patient,
            attachments: [...existing, ...attachments],
          };
        }),
      }));
    },
    [],
  );

  const removeAttachmentFromPatient = useCallback(
    (patientId: string, attachmentId: string) => {
      void deleteAttachmentBlob(attachmentId);
      updateAppStore((prev) => ({
        ...prev,
        patients: prev.patients.map((patient) => {
          if (patient.id !== patientId || !patient.attachments) return patient;
          const remaining = patient.attachments.filter(
            (att) => att.id !== attachmentId,
          );
          return {
            ...patient,
            attachments: remaining.length > 0 ? remaining : undefined,
          };
        }),
      }));
    },
    [],
  );

  const updatePatientSide = useCallback(
    (patientId: string, side: PatientSide | undefined) => {
      updateAppStore((prev) => ({
        ...prev,
        patients: prev.patients.map((patient) =>
          patient.id === patientId ? { ...patient, side } : patient,
        ),
      }));
    },
    [],
  );

  const dischargePatient = useCallback(
    (patientId: string, dischargeDate: string) => {
      const cleanDate = dischargeDate.trim() || getTodayIsoDate();
      updateAppStore((prev) => {
        const existingEpicrisis = prev.epicrisisRecords[patientId];
        const nextEpicrisisRecords = existingEpicrisis
          ? {
              ...prev.epicrisisRecords,
              [patientId]: {
                ...existingEpicrisis,
                dischargeDate: cleanDate,
                epicrisisDischargeDate: cleanDate,
              },
            }
          : prev.epicrisisRecords;

        return {
          ...prev,
          patients: prev.patients.map((patient) =>
            patient.id === patientId
              ? {
                  ...patient,
                  status: "discharged",
                  dischargeDate: cleanDate,
                }
              : patient,
          ),
          epicrisisRecords: nextEpicrisisRecords,
        };
      });
    },
    [],
  );

  const readmitPatient = useCallback(
    (patientId: string, bedNumber: string, side: PatientSide) => {
      updateAppStore((prev) => ({
        ...prev,
        patients: prev.patients.map((patient) =>
          patient.id === patientId
            ? {
                ...patient,
                status: "hospitalized",
                dischargeDate: undefined,
                bedNumber: bedNumber.trim() || patient.bedNumber,
                side,
              }
            : patient,
        ),
      }));
    },
    [],
  );

  const deletePending = useCallback((taskId: string) => {
    const current = getClientStoreSnapshot();
    const target = current.tasks.find((task) => task.id === taskId);
    const blobIds = target?.attachments?.map((att) => att.id) ?? [];
    if (blobIds.length > 0) {
      void deleteAttachmentBlobs(blobIds);
    }
    updateAppStore((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== taskId),
    }));
  }, []);

  const updatePending = useCallback(
    (taskId: string, updates: { title: string; scheduledDate: string }) => {
      updateAppStore((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                title: updates.title.trim() || task.title,
                scheduledDate: updates.scheduledDate || task.scheduledDate,
              }
            : task,
        ),
      }));
    },
    [],
  );

  const handleTogglePendingStep = useCallback((taskId: string) => {
    updateAppStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId ? togglePendingStep(task) : task,
      ),
    }));
  }, []);

  const handleToggleInProgressStep = useCallback((taskId: string) => {
    const nowIso = new Date().toISOString();
    updateAppStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId ? toggleInProgressStep(task, nowIso) : task,
      ),
    }));
  }, []);

  const handleToggleCompletedStep = useCallback((taskId: string) => {
    const nowIso = new Date().toISOString();
    updateAppStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId ? toggleCompletedStep(task, nowIso) : task,
      ),
    }));
  }, []);

  const setFamilyStatus = useCallback(
    (patientId: string, status: FamilyNotifyStatus) => {
      const updatedAt = formatTimestampLabel(new Date());
      updateAppStore((prev) => {
        const existing = prev.familyRecords[patientId];
        return {
          ...prev,
          familyRecords: {
            ...prev.familyRecords,
            [patientId]: {
              patientId,
              status,
              updatedAt,
              note: existing?.note,
            },
          },
        };
      });
    },
    [],
  );

  const updateFamilyNote = useCallback((patientId: string, note: string) => {
    const updatedAt = formatTimestampLabel(new Date());
    updateAppStore((prev) => {
      const existing = prev.familyRecords[patientId];
      return {
        ...prev,
        familyRecords: {
          ...prev.familyRecords,
          [patientId]: {
            patientId,
            status: existing?.status ?? "unregistered",
            updatedAt,
            note: note.trim() || undefined,
          },
        },
      };
    });
  }, []);

  const addReport = useCallback(
    (payload: { patientId?: string; date: string; contentHtml: string }) => {
      const cleanHtml = sanitizeReportHtml(payload.contentHtml);
      if (!cleanHtml) return;
      const nowIso = new Date().toISOString();
      const newReport: ClinicalReport = {
        id: createId("r"),
        patientId: payload.patientId || undefined,
        date: payload.date,
        contentHtml: cleanHtml,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      updateAppStore((prev) => ({
        ...prev,
        reports: [newReport, ...prev.reports],
      }));
    },
    [],
  );

  const updateReport = useCallback(
    (
      reportId: string,
      payload: { patientId?: string; date: string; contentHtml: string },
    ) => {
      const cleanHtml = sanitizeReportHtml(payload.contentHtml);
      if (!cleanHtml) return;
      const nowIso = new Date().toISOString();
      updateAppStore((prev) => ({
        ...prev,
        reports: prev.reports.map((report) =>
          report.id === reportId
            ? {
                ...report,
                patientId: payload.patientId || undefined,
                date: payload.date,
                contentHtml: cleanHtml,
                updatedAt: nowIso,
              }
            : report,
        ),
      }));
    },
    [],
  );

  const deleteReport = useCallback((reportId: string) => {
    updateAppStore((prev) => ({
      ...prev,
      reports: prev.reports.filter((report) => report.id !== reportId),
    }));
  }, []);

  const addLabRecord = useCallback((payload: NewLabRecordPayload) => {
    const id = createId("lab");
    const newRecord: LabRecord = {
      id,
      patientId: payload.patientId,
      panelId: payload.panelId,
      panelTitle: payload.panelTitle.trim() || "Laboratorio",
      collectedAt: payload.collectedAt,
      source: payload.source ?? "manual",
      notes: payload.notes?.trim() || undefined,
      attachmentId: payload.attachmentId,
      results: payload.results,
      createdAt: new Date().toISOString(),
    };
    updateAppStore((prev) => ({
      ...prev,
      labRecords: [newRecord, ...prev.labRecords],
    }));
    return id;
  }, []);

  const updateLabRecord = useCallback(
    (recordId: string, payload: Omit<NewLabRecordPayload, "patientId">) => {
      updateAppStore((prev) => ({
        ...prev,
        labRecords: prev.labRecords.map((record) =>
          record.id === recordId
            ? {
                ...record,
                panelId: payload.panelId,
                panelTitle: payload.panelTitle.trim() || record.panelTitle,
                collectedAt: payload.collectedAt,
                source: payload.source ?? record.source,
                notes: payload.notes?.trim() || undefined,
                attachmentId: payload.attachmentId,
                results: payload.results,
              }
            : record,
        ),
      }));
    },
    [],
  );

  const deleteLabRecord = useCallback((recordId: string) => {
    updateAppStore((prev) => ({
      ...prev,
      labRecords: prev.labRecords.filter((record) => record.id !== recordId),
    }));
  }, []);

  const saveEpicrisis = useCallback((record: EpicrisisRecord) => {
    const stampedRecord: EpicrisisRecord = {
      ...record,
      updatedAt: formatTimestampLabel(new Date()),
    };
    updateAppStore((prev) => ({
      ...prev,
      epicrisisRecords: {
        ...prev.epicrisisRecords,
        [record.patientId]: stampedRecord,
      },
    }));
  }, []);

  const clearEpicrisis = useCallback((patientId: string) => {
    updateAppStore((prev) => {
      const nextEpicrisisRecords = { ...prev.epicrisisRecords };
      delete nextEpicrisisRecords[patientId];
      return {
        ...prev,
        epicrisisRecords: nextEpicrisisRecords,
      };
    });
  }, []);

  const saveHcIngreso = useCallback((record: HcIngresoRecord) => {
    const stampedRecord: HcIngresoRecord = {
      ...record,
      updatedAt: formatTimestampLabel(new Date()),
    };
    updateAppStore((prev) => ({
      ...prev,
      hcIngresoRecords: {
        ...(prev.hcIngresoRecords ?? {}),
        [record.patientId]: stampedRecord,
      },
    }));
  }, []);

  const clearHcIngreso = useCallback((patientId: string) => {
    updateAppStore((prev) => {
      const nextHcIngresoRecords = { ...(prev.hcIngresoRecords ?? {}) };
      delete nextHcIngresoRecords[patientId];
      return {
        ...prev,
        hcIngresoRecords: nextHcIngresoRecords,
      };
    });
  }, []);

  const addBed = useCallback((bedLabel: string, side: PatientSide) => {
    const clean = bedLabel.trim();
    if (!clean) return;
    const normalized = clean.toLowerCase().startsWith("cama")
      ? clean
      : `Cama ${clean}`;
    updateAppStore((prev) => {
      const currentBeds = prev.beds ?? [];
      if (
        currentBeds.some(
          (item) => item.label.toLowerCase() === normalized.toLowerCase(),
        )
      ) {
        return prev;
      }
      const nextBed: HospitalBed = {
        id: createId("bed"),
        label: normalized,
        side,
      };
      return {
        ...prev,
        beds: [...currentBeds, nextBed],
      };
    });
  }, []);

  const removeBed = useCallback((bedId: string) => {
    updateAppStore((prev) => ({
      ...prev,
      beds: (prev.beds ?? []).filter((item) => item.id !== bedId),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    void clearAllAttachmentBlobs();
    updateAppStore(() => INITIAL_SEED_DATA);
  }, []);

  const value = useMemo<PendingStoreContextValue>(
    () => ({
      patients: state.patients,
      yearPatients,
      admissionYearFilter,
      setAdmissionYearFilter: setSelectedAdmissionYear,
      availableAdmissionYears,
      tasks: state.tasks,
      familyRecords: state.familyRecords,
      reports: state.reports,
      labRecords: state.labRecords,
      epicrisisRecords: state.epicrisisRecords,
      hcIngresoRecords: state.hcIngresoRecords ?? {},
      beds: state.beds ?? [],
      addPendingToPatient,
      addAttachmentsToTask,
      removeAttachmentFromTask,
      updateTaskStatusNote,
      updateAttachmentNote,
      addPatient,
      addPatientAndPending,
      updatePatient,
      deletePatient,
      addAttachmentsToPatient,
      removeAttachmentFromPatient,
      updatePatientSide,
      dischargePatient,
      readmitPatient,
      deletePending,
      updatePending,
      handleTogglePendingStep,
      handleToggleInProgressStep,
      handleToggleCompletedStep,
      setFamilyStatus,
      updateFamilyNote,
      addReport,
      updateReport,
      deleteReport,
      addLabRecord,
      updateLabRecord,
      deleteLabRecord,
      saveEpicrisis,
      clearEpicrisis,
      saveHcIngreso,
      clearHcIngreso,
      addBed,
      removeBed,
      resetDemoData,
    }),
    [
      state.patients,
      yearPatients,
      admissionYearFilter,
      availableAdmissionYears,
      state.tasks,
      state.familyRecords,
      state.reports,
      state.labRecords,
      state.epicrisisRecords,
      state.hcIngresoRecords,
      state.beds,
      addPendingToPatient,
      addAttachmentsToTask,
      removeAttachmentFromTask,
      updateTaskStatusNote,
      updateAttachmentNote,
      addPatient,
      addPatientAndPending,
      updatePatient,
      deletePatient,
      addAttachmentsToPatient,
      removeAttachmentFromPatient,
      updatePatientSide,
      dischargePatient,
      readmitPatient,
      deletePending,
      updatePending,
      handleTogglePendingStep,
      handleToggleInProgressStep,
      handleToggleCompletedStep,
      setFamilyStatus,
      updateFamilyNote,
      addReport,
      updateReport,
      deleteReport,
      addLabRecord,
      updateLabRecord,
      deleteLabRecord,
      saveEpicrisis,
      clearEpicrisis,
      saveHcIngreso,
      clearHcIngreso,
      addBed,
      removeBed,
      resetDemoData,
    ],
  );

  return (
    <PendingStoreContext.Provider value={value}>
      {children}
    </PendingStoreContext.Provider>
  );
}

export function usePendingStore(): PendingStoreContextValue {
  const ctx = useContext(PendingStoreContext);
  if (!ctx) {
    throw new Error(
      "usePendingStore debe usarse dentro de PendingStoreProvider",
    );
  }
  return ctx;
}
