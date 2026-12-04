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
import {
  PatientPendingMobileCard,
  PatientPendingRow,
} from "@/components/pending-list/PatientPendingRow";
import { PendingFiltersBar } from "@/components/pending-list/PendingFiltersBar";
import { PrintReportModal } from "@/components/pending-list/PrintReportModal";
import { LiveClock } from "@/components/shared/layout/LiveClock";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/cn";
import { formatClockTime, formatLongDate, getTodayIsoDate } from "@/lib/dates";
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
import type { PendingColumnId, PendingFilter } from "@/types/pending";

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
    addPendingToPatient,
    addAttachmentsToTask,
    removeAttachmentFromTask,
    addPatient,
    addPatientAndPending,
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
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printGeneratedAt, setPrintGeneratedAt] = useState("");
  const [modalDefaultDate, setModalDefaultDate] = useState("2026-12-03");

  const counts = useMemo(() => countPendingStatuses(tasks), [tasks]);

  const rows = useMemo(() => {
    const matched = patients
      .filter((patient) => matchesPatientQuery(patient, query))
      .map((patient) => {
        const patientTasks = tasks.filter(
          (task) => task.patientId === patient.id,
        );
        const visibleTasks = filterTasksByStatus(patientTasks, filter);
        const completedPatientTasks = patientTasks.filter(
          (task) => task.status === "completed",
        ).length;
        const attachmentCount = patientTasks.reduce(
          (acc, task) => acc + (task.attachments?.length ?? 0),
          0,
        );
        return {
          patient,
          visibleTasks,
          totalPatientTasks: patientTasks.length,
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
      const diff = a.totalPatientTasks - b.totalPatientTasks;
      return sort.direction === "asc" ? diff : -diff;
    });
  }, [patients, tasks, query, filter, sort]);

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

  function handleOpenAttachments(patientId: string, initialAttachmentId?: string) {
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
      {/* Reloj en móvil sobre la carpeta */}
      <div className="mb-2 flex justify-end sm:hidden">
        <LiveClock />
      </div>

      <div className="clinical-folder-wrapper">
        {/* Reloj notorio alineado a la derecha sobre la carpeta en escritorio/tablet */}
        <div className="hidden sm:absolute sm:top-0 sm:right-0 sm:z-10 sm:block">
          <LiveClock />
        </div>

        {/* Segunda pestaña posterior desplazada para efecto de carpeta real */}
        <div className="clinical-folder-backtab" aria-hidden="true" />

        {/* Pestaña principal prominente con ícono médico de carpeta + título */}
        <div className="clinical-folder-tab">
          <svg
            aria-hidden="true"
            viewBox="0 0 28 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-7 shrink-0 sm:h-7 sm:w-8"
          >
            <path
              d="M2.5 5.5C2.5 3.84315 3.84315 2.5 5.5 2.5H10.1716C10.9672 2.5 11.7303 2.81607 12.2929 3.37868L13.7071 4.79289C14.2697 5.3555 15.0328 5.67157 15.8284 5.67157H22.5C24.1569 5.67157 25.5 7.01472 25.5 8.67157V18.5C25.5 20.1569 24.1569 21.5 22.5 21.5H5.5C3.84315 21.5 2.5 20.1569 2.5 18.5V5.5Z"
              fill="currentColor"
            />
            <path
              d="M14 10V17.2M10.4 13.6H17.6"
              stroke="var(--primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          <h1 className="text-sm font-bold tracking-wide sm:text-base">
            Lista de Pacientes
          </h1>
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
            ) : (
              <>
                {/* Tabla semántica en escritorio con columnas arrastrables */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-border bg-muted text-muted-foreground border-b text-xs font-semibold tracking-wide uppercase">
                        {columnOrder.map((colId) => {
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
                                "group cursor-grab px-4 py-2.5 whitespace-nowrap transition-colors select-none active:cursor-grabbing",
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
                          totalPatientTasks,
                          attachmentCount,
                        }) => (
                          <PatientPendingRow
                            key={patient.id}
                            patient={patient}
                            tasks={visibleTasks}
                            totalPatientTasks={totalPatientTasks}
                            attachmentCount={attachmentCount}
                            density={config.rowDensity}
                            columnOrder={columnOrder}
                            draggedColumn={draggedColumn}
                            dropTargetColumn={dropTargetColumn}
                            onInspect={handleInspectPatient}
                            onAddPending={handleOpenAddPendingForPatient}
                            onViewAttachments={(id) =>
                              handleOpenAttachments(id)
                            }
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
                      totalPatientTasks,
                      attachmentCount,
                      completedPatientTasks,
                    }) => (
                      <PatientPendingMobileCard
                        key={patient.id}
                        patient={patient}
                        tasks={visibleTasks}
                        totalPatientTasks={totalPatientTasks}
                        attachmentCount={attachmentCount}
                        completedPatientTasks={completedPatientTasks}
                        density={config.rowDensity}
                        onInspect={handleInspectPatient}
                        onAddPending={handleOpenAddPendingForPatient}
                        onViewAttachments={(id) => handleOpenAttachments(id)}
                      />
                    ),
                  )}
                </div>
              </>
            )}

            <div className="border-border bg-muted text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-xs tabular-nums">
              <span>
                Mostrando {rows.length} de {patients.length} pacientes ·{" "}
                {visibleTasksCount} estudios
              </span>

              <div className="flex flex-wrap items-center gap-3">
                <span className="hidden md:inline">
                  Arrastra los encabezados para reordenar columnas
                </span>
                {hasCustomColumnOrder ? (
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
        onOpenAttachment={(patientId, attachmentId) => {
          setSelectedPatientId(null);
          handleOpenAttachments(patientId, attachmentId);
        }}
        onAddAttachmentsToTask={addAttachmentsToTask}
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
        onRemoveAttachment={removeAttachmentFromTask}
      />

      <AddPatientModal
        key={isNewPatientModalOpen ? "add-patient-open" : "add-patient-closed"}
        open={isNewPatientModalOpen}
        defaultDate={modalDefaultDate}
        onClose={() => setIsNewPatientModalOpen(false)}
        onAddPatient={addPatient}
        onAddPatientAndPending={addPatientAndPending}
      />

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
