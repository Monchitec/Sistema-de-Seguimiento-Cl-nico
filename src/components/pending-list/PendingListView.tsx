"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { DragEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ClipboardList,
  GripVertical,
  RotateCcw,
} from "lucide-react";
import { AddPatientModal } from "@/components/pending-list/AddPatientModal";
import { AddPendingModal } from "@/components/pending-list/AddPendingModal";
import { PatientAttachmentsModal } from "@/components/pending-list/PatientAttachmentsModal";
import { PatientDetailModal } from "@/components/pending-list/PatientDetailModal";
import { PatientFlipCard } from "@/components/pending-list/PatientFlipCard";
import {
  PatientPendingMobileCard,
  PatientPendingRow,
} from "@/components/pending-list/PatientPendingRow";
import { PendingFiltersBar } from "@/components/pending-list/PendingFiltersBar";
import { PrintReportModal } from "@/components/pending-list/PrintReportModal";
import { LiveClock } from "@/components/shared/layout/LiveClock";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Button } from "@/components/shared/ui/Button";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { Modal } from "@/components/shared/ui/Modal";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/cn";
import { formatClockTime, formatLongDate, getTodayIsoDate } from "@/lib/dates";
import { getPatientLabAlertStats } from "@/lib/labAnalytics";
import {
  DEFAULT_COLUMN_ORDER,
  isDefaultColumnOrder,
  loadColumnOrder,
  PENDING_COLUMN_META,
  reorderColumns,
  saveColumnOrder,
} from "@/lib/tableColumns";
import {
  countPendingStatuses,
  filterTasksByStatus,
  matchesPatientQuery,
} from "@/lib/workflow";
import type { PatientSide } from "@/types/patient";
import type { PendingColumnId, PendingFilter } from "@/types/pending";

type PatientTab = "all" | PatientSide;

const PATIENT_TABS: readonly { key: PatientTab; label: string }[] = [
  { key: "all", label: "Lista de Pacientes" },
  { key: "A", label: "Lado A" },
  { key: "Z", label: "Lado Z" },
];

type SortConfig =
  | { key: "none"; direction: "asc" }
  | { key: "bed" | "studyCount"; direction: "asc" | "desc" };

let cachedColumnOrder: PendingColumnId[] | null = null;
const columnListeners = new Set<() => void>();

function getClientColumnOrder(): PendingColumnId[] {
  if (cachedColumnOrder === null) {
    cachedColumnOrder = loadColumnOrder();
  }
  return cachedColumnOrder;
}

function getServerColumnOrder(): readonly PendingColumnId[] {
  return DEFAULT_COLUMN_ORDER;
}

function subscribeColumns(listener: () => void): () => void {
  columnListeners.add(listener);
  return () => {
    columnListeners.delete(listener);
  };
}

function updateColumnOrderStore(nextOrder: PendingColumnId[]): void {
  cachedColumnOrder = nextOrder;
  saveColumnOrder(nextOrder);
  columnListeners.forEach((listener) => listener());
}

export function PendingListView() {
  const {
    patients,
    tasks,
    familyRecords,
    reports,
    labRecords,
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
    deletePending,
    handleTogglePendingStep,
    handleToggleInProgressStep,
    handleToggleCompletedStep,
  } = usePendingStore();
  const { config, setRowDensity } = useTheme();

  const columnOrder = useSyncExternalStore(
    subscribeColumns,
    getClientColumnOrder,
    getServerColumnOrder,
  );

  const [activeTab, setActiveTab] = useState<PatientTab>("all");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PendingFilter>("all");
  const [sort, setSort] = useState<SortConfig>({
    key: "none",
    direction: "asc",
  });
  const [draggedColumn, setDraggedColumn] = useState<PendingColumnId | null>(
    null,
  );
  const [dropTargetColumn, setDropTargetColumn] =
    useState<PendingColumnId | null>(null);

  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    null,
  );
  const [attachmentsModalState, setAttachmentsModalState] = useState<{
    patientId: string;
    initialAttachmentId?: string;
  } | null>(null);
  const [addPendingPatientId, setAddPendingPatientId] = useState<string | null>(
    null,
  );
  const [isNewPatientModalOpen, setIsNewPatientModalOpen] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [deletingPatientId, setDeletingPatientId] = useState<string | null>(
    null,
  );
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printGeneratedAt, setPrintGeneratedAt] = useState("");
  const [modalDefaultDate, setModalDefaultDate] = useState("2026-12-03");

  const sideCounts = useMemo(
    () => ({
      all: patients.length,
      A: patients.filter((patient) => patient.side === "A").length,
      Z: patients.filter((patient) => patient.side === "Z").length,
    }),
    [patients],
  );

  const tabPatients = useMemo(
    () =>
      activeTab === "all"
        ? patients
        : patients.filter((patient) => patient.side === activeTab),
    [patients, activeTab],
  );

  const tabPatientIds = useMemo(
    () => new Set(tabPatients.map((patient) => patient.id)),
    [tabPatients],
  );

  const tabTasks = useMemo(
    () => tasks.filter((task) => tabPatientIds.has(task.patientId)),
    [tasks, tabPatientIds],
  );

  const visibleColumns = useMemo(
    () =>
      activeTab === "all"
        ? columnOrder
        : columnOrder.filter((colId) => colId !== "side"),
    [columnOrder, activeTab],
  );

  const counts = useMemo(() => countPendingStatuses(tabTasks), [tabTasks]);

  const rows = useMemo(() => {
    const matched = tabPatients
      .filter((patient) => matchesPatientQuery(patient, query))
      .map((patient) => {
        const patientTasks = tasks.filter(
          (task) => task.patientId === patient.id,
        );
        const visibleTasks = filterTasksByStatus(patientTasks, filter);
        const completedPatientTasks = patientTasks.filter(
          (task) => task.status === "completed",
        ).length;
        const attachmentCount =
          (patient.attachments?.length ?? 0) +
          patientTasks.reduce(
            (acc, task) => acc + (task.attachments?.length ?? 0),
            0,
          );
        const labStats = getPatientLabAlertStats(labRecords, patient.id);
        return {
          patient,
          visibleTasks,
          totalPatientTasks: patientTasks.length,
          labCount: labStats.totalRecords,
          labAbnormalCount: labStats.abnormalCount,
          labCriticalCount: labStats.criticalCount,
          labLatestCollectedAt: labStats.latestCollectedAt,
          attachmentCount,
          completedPatientTasks,
        };
      })
      .filter(({ visibleTasks }) =>
        filter === "all" ? true : visibleTasks.length > 0,
      );

    if (sort.key === "none") return matched;

    return [...matched].sort((a, b) => {
      if (sort.key === "bed") {
        const comparison = a.patient.bedNumber.localeCompare(
          b.patient.bedNumber,
          "es",
          {
            numeric: true,
            sensitivity: "base",
          },
        );
        return sort.direction === "asc" ? comparison : -comparison;
      }
      const diff =
        a.labCount + a.attachmentCount - (b.labCount + b.attachmentCount);
      return sort.direction === "asc" ? diff : -diff;
    });
  }, [tabPatients, tasks, labRecords, query, filter, sort]);

  const visibleTasksCount = useMemo(
    () => rows.reduce((acc, row) => acc + row.visibleTasks.length, 0),
    [rows],
  );

  const inspectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId) ?? null,
    [patients, selectedPatientId],
  );

  const inspectedTasks = useMemo(
    () =>
      inspectedPatient
        ? tasks.filter((task) => task.patientId === inspectedPatient.id)
        : [],
    [inspectedPatient, tasks],
  );

  const addPendingTargetPatient = useMemo(
    () =>
      patients.find((patient) => patient.id === addPendingPatientId) ?? null,
    [patients, addPendingPatientId],
  );

  const editingPatient = useMemo(
    () => patients.find((patient) => patient.id === editingPatientId) ?? null,
    [patients, editingPatientId],
  );

  const deletingPatient = useMemo(
    () => patients.find((patient) => patient.id === deletingPatientId) ?? null,
    [patients, deletingPatientId],
  );

  const attachmentsPatient = useMemo(
    () =>
      attachmentsModalState
        ? (patients.find(
            (patient) => patient.id === attachmentsModalState.patientId,
          ) ?? null)
        : null,
    [patients, attachmentsModalState],
  );

  const attachmentsTasks = useMemo(
    () =>
      attachmentsPatient
        ? tasks.filter((task) => task.patientId === attachmentsPatient.id)
        : [],
    [attachmentsPatient, tasks],
  );

  const hasCustomColumnOrder = !isDefaultColumnOrder(columnOrder);

  function handleInspectPatient(patientId: string) {
    setSelectedPatientId(patientId);
  }

  function handleOpenAttachments(
    patientId: string,
    initialAttachmentId?: string,
  ) {
    setAttachmentsModalState({ patientId, initialAttachmentId });
  }

  function handleOpenNewPatient() {
    setModalDefaultDate(getTodayIsoDate());
    setIsNewPatientModalOpen(true);
  }

  function handleOpenPrintModal() {
    const now = new Date();
    setPrintGeneratedAt(`${formatLongDate(now)} · ${formatClockTime(now)}`);
    setIsPrintModalOpen(true);
  }

  function handleOpenAddPendingForPatient(patientId: string) {
    setModalDefaultDate(getTodayIsoDate());
    setAddPendingPatientId(patientId);
  }

  function handleToggleSort(columnKey: "bed" | "studyCount") {
    setSort((prev) => {
      if (prev.key !== columnKey) {
        return {
          key: columnKey,
          direction: columnKey === "studyCount" ? "desc" : "asc",
        };
      }
      if (columnKey === "bed") {
        return prev.direction === "asc"
          ? { key: "bed", direction: "desc" }
          : { key: "none", direction: "asc" };
      }
      return prev.direction === "desc"
        ? { key: "studyCount", direction: "asc" }
        : { key: "none", direction: "asc" };
    });
  }

  function handleDragStart(
    event: DragEvent<HTMLTableCellElement>,
    colId: PendingColumnId,
  ) {
    setDraggedColumn(colId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", colId);
  }

  function handleDragOver(
    event: DragEvent<HTMLTableCellElement>,
    colId: PendingColumnId,
  ) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dropTargetColumn !== colId) {
      setDropTargetColumn(colId);
    }
  }

  function handleDrop(
    event: DragEvent<HTMLTableCellElement>,
    targetId: PendingColumnId,
  ) {
    event.preventDefault();
    const sourceId =
      draggedColumn ??
      (event.dataTransfer.getData("text/plain") as PendingColumnId | "");
    if (sourceId && sourceId !== targetId) {
      updateColumnOrderStore(
        reorderColumns(columnOrder, sourceId as PendingColumnId, targetId),
      );
    }
    setDraggedColumn(null);
    setDropTargetColumn(null);
  }

  function handleDragEnd() {
    setDraggedColumn(null);
    setDropTargetColumn(null);
  }

  function renderSortIcon(columnKey: "bed" | "studyCount") {
    if (sort.key === columnKey) {
      return sort.direction === "asc" ? (
        <ArrowUp className="text-primary h-3.5 w-3.5" strokeWidth={2} />
      ) : (
        <ArrowDown className="text-primary h-3.5 w-3.5" strokeWidth={2} />
      );
    }
    return <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.75} />;
  }

  return (
    <section aria-label="Lista de pacientes y pendientes">
      <h1 className="sr-only">Lista de Pacientes</h1>

      <div className="clinical-folder-wrapper">
        {/* Reloj notorio alineado a la derecha sobre la carpeta en tablet y escritorio */}
        <div className="hidden md:absolute md:-top-2 md:right-0 md:z-10 md:block">
          <LiveClock />
        </div>

        {/* Pestañas reales de carpeta clínica: Lista de Pacientes, Lado A y Lado Z */}
        <div
          className="clinical-folder-tabs"
          role="tablist"
          aria-label="Listas de pacientes por lado"
        >
          <svg
            width="0"
            height="0"
            aria-hidden="true"
            className="pointer-events-none absolute"
          >
            <defs>
              <linearGradient
                id="ssc-tab-active-grad"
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
                id="ssc-tab-inactive-grad"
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

          {PATIENT_TABS.map((tab, index) => {
            const isActive = activeTab === tab.key;
            const activeIndex = PATIENT_TABS.findIndex(
              (item) => item.key === activeTab,
            );
            const zIndex = isActive ? 4 : 3 - Math.abs(index - activeIndex);
            const isFirst = tab.key === "all";
            const fillUrl = isActive
              ? "url(#ssc-tab-active-grad)"
              : "url(#ssc-tab-inactive-grad)";

            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                style={{ zIndex }}
                className={cn(
                  "clinical-folder-tab-btn",
                  isActive ? "is-active" : "is-inactive",
                  !isFirst && "clinical-folder-tab-side",
                )}
              >
                {/* Ala izquierda: esquina redondeada en Lista de Pacientes, inclinada en Lado A / Lado Z */}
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

                {/* Centro de la pestaña */}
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
                  ) : null}

                  {isFirst ? (
                    <span
                      className={
                        isActive
                          ? "text-sm font-bold tracking-wide sm:text-base"
                          : undefined
                      }
                    >
                      <span className="sm:hidden">Todos</span>
                      <span className="hidden sm:inline">{tab.label}</span>
                    </span>
                  ) : (
                    <span
                      className={
                        isActive
                          ? "text-sm font-bold tracking-wide sm:text-base"
                          : undefined
                      }
                    >
                      {tab.label}
                    </span>
                  )}

                  <span className="clinical-folder-tab-count">
                    {sideCounts[tab.key]}
                  </span>
                </span>

                {/* Ala derecha inclinada */}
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

        {/* Marco frontal de carpeta clínica + hoja interior blanca */}
        <div className="clinical-folder-frame">
          <div className="clinical-folder-body">
            <PendingFiltersBar
              query={query}
              onQueryChange={setQuery}
              filter={filter}
              onFilterChange={setFilter}
              counts={counts}
              density={config.rowDensity}
              onDensityChange={setRowDensity}
              onOpenPrintModal={handleOpenPrintModal}
              onOpenNewPatient={handleOpenNewPatient}
            />

            {rows.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="h-6 w-6" strokeWidth={1.75} />}
                title="No se encontraron pacientes"
                description="Ajusta el texto de búsqueda o el filtro de estado, o registra un nuevo paciente."
              />
            ) : config.rowDensity === "quick" ? (
              /* Vista profesional en Tarjetas con volteo 3D */
              <div className="bg-muted/30 grid grid-cols-1 gap-4 p-3.5 sm:grid-cols-2 sm:p-5 lg:grid-cols-3 2xl:grid-cols-4">
                {rows.map(
                  (
                    {
                      patient,
                      visibleTasks,
                      labCount,
                      labAbnormalCount,
                      labCriticalCount,
                      labLatestCollectedAt,
                      attachmentCount,
                    },
                    index,
                  ) => (
                    <PatientFlipCard
                      key={patient.id}
                      patient={patient}
                      tasks={visibleTasks}
                      familyRecord={familyRecords[patient.id]}
                      labCount={labCount}
                      labAbnormalCount={labAbnormalCount}
                      labCriticalCount={labCriticalCount}
                      labLatestCollectedAt={labLatestCollectedAt}
                      attachmentCount={attachmentCount}
                      showSide={activeTab === "all"}
                      index={index}
                      onInspect={handleInspectPatient}
                      onAddPending={handleOpenAddPendingForPatient}
                      onViewAttachments={(id) => handleOpenAttachments(id)}
                      onEditPatient={(id) => setEditingPatientId(id)}
                      onDeletePatient={(id) => setDeletingPatientId(id)}
                    />
                  ),
                )}
              </div>
            ) : (
              <>
                {/* Tabla semántica en escritorio con columnas arrastrables */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-border bg-muted text-muted-foreground border-b text-xs font-semibold tracking-wide uppercase">
                        {visibleColumns.map((colId) => {
                          const meta = PENDING_COLUMN_META[colId];
                          const isDragged = draggedColumn === colId;
                          const isDropTarget =
                            dropTargetColumn === colId &&
                            draggedColumn !== colId;
                          const alignClass =
                            meta.align === "center"
                              ? "justify-center"
                              : meta.align === "right"
                                ? "justify-end"
                                : "justify-start";

                          return (
                            <th
                              key={colId}
                              scope="col"
                              draggable
                              onDragStart={(event) =>
                                handleDragStart(event, colId)
                              }
                              onDragOver={(event) =>
                                handleDragOver(event, colId)
                              }
                              onDrop={(event) => handleDrop(event, colId)}
                              onDragEnd={handleDragEnd}
                              title="Arrastra para mover esta columna"
                              className={cn(
                                "group cursor-grab px-2 py-2.5 whitespace-nowrap transition-colors select-none active:cursor-grabbing lg:px-2.5 xl:px-3.5",
                                isDragged && "opacity-45",
                                isDropTarget &&
                                  "bg-primary-soft text-primary ring-primary ring-2 ring-inset",
                              )}
                            >
                              <div
                                className={cn(
                                  "flex items-center gap-1.5",
                                  alignClass,
                                )}
                              >
                                <GripVertical
                                  className="h-3.5 w-3.5 shrink-0 opacity-35 transition-opacity group-hover:opacity-100"
                                  strokeWidth={1.75}
                                />
                                {colId === "bed" || colId === "studyCount" ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSort(colId)}
                                    className="hover:text-foreground focus-visible:ring-primary inline-flex cursor-pointer items-center gap-1 rounded uppercase transition-colors focus-visible:ring-2 focus-visible:outline-none"
                                  >
                                    <span>{meta.label}</span>
                                    {renderSortIcon(colId)}
                                  </button>
                                ) : (
                                  <span>{meta.label}</span>
                                )}
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-border divide-y">
                      {rows.map(
                        ({
                          patient,
                          visibleTasks,
                          labCount,
                          labAbnormalCount,
                          labCriticalCount,
                          labLatestCollectedAt,
                          attachmentCount,
                        }) => (
                          <PatientPendingRow
                            key={patient.id}
                            patient={patient}
                            tasks={visibleTasks}
                            labCount={labCount}
                            labAbnormalCount={labAbnormalCount}
                            labCriticalCount={labCriticalCount}
                            labLatestCollectedAt={labLatestCollectedAt}
                            attachmentCount={attachmentCount}
                            density={config.rowDensity}
                            columnOrder={visibleColumns}
                            draggedColumn={draggedColumn}
                            dropTargetColumn={dropTargetColumn}
                            onInspect={handleInspectPatient}
                            onAddPending={handleOpenAddPendingForPatient}
                            onViewAttachments={(id) =>
                              handleOpenAttachments(id)
                            }
                            onEditPatient={(id) => setEditingPatientId(id)}
                            onDeletePatient={(id) => setDeletingPatientId(id)}
                          />
                        ),
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Tarjetas compactas en móvil */}
                <div className="divide-border divide-y md:hidden">
                  {rows.map(
                    ({
                      patient,
                      visibleTasks,
                      labCount,
                      labAbnormalCount,
                      labCriticalCount,
                      labLatestCollectedAt,
                      attachmentCount,
                      completedPatientTasks,
                    }) => (
                      <PatientPendingMobileCard
                        key={patient.id}
                        patient={patient}
                        tasks={visibleTasks}
                        labCount={labCount}
                        labAbnormalCount={labAbnormalCount}
                        labCriticalCount={labCriticalCount}
                        labLatestCollectedAt={labLatestCollectedAt}
                        attachmentCount={attachmentCount}
                        completedPatientTasks={completedPatientTasks}
                        showSide={activeTab === "all"}
                        density={config.rowDensity}
                        onInspect={handleInspectPatient}
                        onAddPending={handleOpenAddPendingForPatient}
                        onViewAttachments={(id) => handleOpenAttachments(id)}
                        onEditPatient={(id) => setEditingPatientId(id)}
                        onDeletePatient={(id) => setDeletingPatientId(id)}
                      />
                    ),
                  )}
                </div>
              </>
            )}

            <div className="border-border bg-muted text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-xs tabular-nums">
              <span>
                Mostrando {rows.length} de {tabPatients.length} pacientes ·{" "}
                {visibleTasksCount} estudios
              </span>

              <div className="flex flex-wrap items-center gap-3">
                {config.rowDensity === "quick" ? (
                  <span>
                    Haz clic en una tarjeta para voltearla y ver sus estados
                  </span>
                ) : (
                  <span className="hidden md:inline">
                    Arrastra los encabezados para reordenar columnas
                  </span>
                )}
                {config.rowDensity !== "quick" && hasCustomColumnOrder ? (
                  <button
                    type="button"
                    onClick={() =>
                      updateColumnOrderStore([...DEFAULT_COLUMN_ORDER])
                    }
                    className="text-primary inline-flex cursor-pointer items-center gap-1 font-semibold hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" strokeWidth={2} />
                    <span>Restablecer columnas</span>
                  </button>
                ) : null}
                {sort.key !== "none" ? (
                  <button
                    type="button"
                    onClick={() => setSort({ key: "none", direction: "asc" })}
                    className="text-primary cursor-pointer font-semibold hover:underline"
                  >
                    Quitar orden
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      <PatientDetailModal
        key={
          inspectedPatient ? `detail-${inspectedPatient.id}` : "detail-closed"
        }
        patient={inspectedPatient}
        tasks={inspectedTasks}
        familyRecord={
          inspectedPatient ? familyRecords[inspectedPatient.id] : undefined
        }
        onClose={() => setSelectedPatientId(null)}
        onAddPending={handleOpenAddPendingForPatient}
        onTogglePending={handleTogglePendingStep}
        onToggleInProgress={handleToggleInProgressStep}
        onToggleCompleted={handleToggleCompletedStep}
        onDeleteTask={deletePending}
        onAddAttachmentsToTask={addAttachmentsToTask}
        onUpdateStatusNote={updateTaskStatusNote}
      />

      <PatientAttachmentsModal
        key={
          attachmentsPatient
            ? `attachments-${attachmentsPatient.id}`
            : "attachments-closed"
        }
        patient={attachmentsPatient}
        tasks={attachmentsTasks}
        initialAttachmentId={attachmentsModalState?.initialAttachmentId}
        onClose={() => setAttachmentsModalState(null)}
        onAddPatientAttachments={addAttachmentsToPatient}
        onRemoveAttachment={(taskId, attachmentId) => {
          if (taskId) {
            removeAttachmentFromTask(taskId, attachmentId);
          } else if (attachmentsPatient) {
            removeAttachmentFromPatient(attachmentsPatient.id, attachmentId);
          }
        }}
        onUpdateAttachmentNote={(taskId, attachmentId, note) => {
          if (attachmentsPatient) {
            updateAttachmentNote(
              attachmentsPatient.id,
              taskId,
              attachmentId,
              note,
            );
          }
        }}
      />

      <AddPatientModal
        key={
          editingPatient
            ? `edit-patient-${editingPatient.id}`
            : isNewPatientModalOpen
              ? `add-patient-open-${activeTab}`
              : "add-patient-closed"
        }
        open={isNewPatientModalOpen || Boolean(editingPatient)}
        defaultDate={modalDefaultDate}
        defaultSide={activeTab === "all" ? undefined : activeTab}
        editingPatient={editingPatient}
        onClose={() => {
          setIsNewPatientModalOpen(false);
          setEditingPatientId(null);
        }}
        onAddPatient={addPatient}
        onAddPatientAndPending={addPatientAndPending}
        onUpdatePatient={updatePatient}
      />

      <Modal
        open={Boolean(deletingPatient)}
        onClose={() => setDeletingPatientId(null)}
        size="md"
        title="Eliminar Paciente"
        subtitle="Esta acción eliminará al paciente, sus pendientes, archivos adjuntos y notas asociadas."
      >
        {deletingPatient ? (
          <div className="space-y-4">
            <p className="text-foreground text-sm">
              ¿Confirmas eliminar a{" "}
              <strong>
                {deletingPatient.firstName} {deletingPatient.lastName}
              </strong>{" "}
              ({deletingPatient.bedNumber} · HCL {deletingPatient.dni})?
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeletingPatientId(null)}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                className="bg-status-alert text-status-alert-foreground hover:opacity-90"
                onClick={() => {
                  deletePatient(deletingPatient.id);
                  if (selectedPatientId === deletingPatient.id) {
                    setSelectedPatientId(null);
                  }
                  setDeletingPatientId(null);
                }}
              >
                Eliminar paciente
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <AddPendingModal
        key={
          addPendingTargetPatient
            ? `add-pending-${addPendingTargetPatient.id}`
            : "add-pending-closed"
        }
        patient={addPendingTargetPatient}
        defaultDate={modalDefaultDate}
        onClose={() => setAddPendingPatientId(null)}
        onAddPending={addPendingToPatient}
      />

      <PrintReportModal
        key={isPrintModalOpen ? "print-open" : "print-closed"}
        open={isPrintModalOpen}
        patients={patients}
        tasks={tasks}
        familyRecords={familyRecords}
        reports={reports}
        generatedAtLabel={printGeneratedAt}
        onClose={() => setIsPrintModalOpen(false)}
      />
    </section>
  );
}
