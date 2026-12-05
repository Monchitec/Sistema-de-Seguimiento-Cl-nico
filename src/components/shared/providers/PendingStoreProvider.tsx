"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import {
  clearAllAttachmentBlobs,
  deleteAttachmentBlob,
  deleteAttachmentBlobs,
} from "@/lib/attachmentStorage";
import { formatTimestampLabel } from "@/lib/dates";
import { sanitizeReportHtml } from "@/lib/sanitizeHtml";
import type { AppStoreState } from "@/lib/seedData";
import { INITIAL_SEED_DATA } from "@/lib/seedData";
import { loadAppStoreState, saveAppStoreState } from "@/lib/storage";
import {
  toggleCompletedStep,
  toggleInProgressStep,
  togglePendingStep,
} from "@/lib/workflow";
import type { FamilyContactRecord, FamilyNotifyStatus } from "@/types/family";
import type { Patient, PatientSide } from "@/types/patient";
import type { PendingAttachment, PendingTask } from "@/types/pending";
import type { ClinicalReport } from "@/types/report";

export interface NewPatientPayload {
  dni: string;
  firstName: string;
  lastName: string;
  bedNumber: string;
  phone?: string;
  side?: PatientSide;
}

export interface PendingStoreContextValue {
  patients: Patient[];
  tasks: PendingTask[];
  familyRecords: Record<string, FamilyContactRecord>;
  reports: ClinicalReport[];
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
  addPatient: (patient: NewPatientPayload) => string;
  addPatientAndPending: (
    patient: NewPatientPayload,
    title: string,
    scheduledDate: string,
  ) => string;
  updatePatientSide: (patientId: string, side: PatientSide | undefined) => void;
  deletePending: (taskId: string) => void;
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

  const addPatient = useCallback((patientData: NewPatientPayload): string => {
    const patientId = createId("p");
    const newPatient: Patient = {
      id: patientId,
      dni: patientData.dni.trim(),
      firstName: patientData.firstName.trim(),
      lastName: patientData.lastName.trim(),
      bedNumber: patientData.bedNumber.trim(),
      phone: patientData.phone?.trim() || undefined,
      side: patientData.side,
    };

    updateAppStore((prev) => ({
      ...prev,
      patients: [newPatient, ...prev.patients],
      familyRecords: {
        ...prev.familyRecords,
        [patientId]: {
          patientId,
          status: "unregistered",
        },
      },
    }));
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
        dni: patientData.dni.trim(),
        firstName: patientData.firstName.trim(),
        lastName: patientData.lastName.trim(),
        bedNumber: patientData.bedNumber.trim(),
        phone: patientData.phone?.trim() || undefined,
        side: patientData.side,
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

      updateAppStore((prev) => ({
        ...prev,
        patients: [newPatient, ...prev.patients],
        tasks: newTask ? [newTask, ...prev.tasks] : prev.tasks,
        familyRecords: {
          ...prev.familyRecords,
          [patientId]: {
            patientId,
            status: "unregistered",
          },
        },
      }));
      return patientId;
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

  const resetDemoData = useCallback(() => {
    void clearAllAttachmentBlobs();
    updateAppStore(() => INITIAL_SEED_DATA);
  }, []);

  const value = useMemo<PendingStoreContextValue>(
    () => ({
      patients: state.patients,
      tasks: state.tasks,
      familyRecords: state.familyRecords,
      reports: state.reports,
      addPendingToPatient,
      addAttachmentsToTask,
      removeAttachmentFromTask,
      addPatient,
      addPatientAndPending,
      updatePatientSide,
      deletePending,
      handleTogglePendingStep,
      handleToggleInProgressStep,
      handleToggleCompletedStep,
      setFamilyStatus,
      updateFamilyNote,
      addReport,
      updateReport,
      deleteReport,
      resetDemoData,
    }),
    [
      state.patients,
      state.tasks,
      state.familyRecords,
      state.reports,
      addPendingToPatient,
      addAttachmentsToTask,
      removeAttachmentFromTask,
      addPatient,
      addPatientAndPending,
      updatePatientSide,
      deletePending,
      handleTogglePendingStep,
      handleToggleInProgressStep,
      handleToggleCompletedStep,
      setFamilyStatus,
      updateFamilyNote,
      addReport,
      updateReport,
      deleteReport,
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
