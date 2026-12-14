import type { PendingColumnId } from "@/types/pending";

export const PENDING_COLUMNS_STORAGE_KEY = "lista-pendientes:columns:v2";

export const DEFAULT_COLUMN_ORDER: readonly PendingColumnId[] = [
  "dni",
  "patient",
  "bed",
  "side",
  "studyCount",
  "status",
  "actions",
];

export interface PendingColumnMeta {
  id: PendingColumnId;
  label: string;
  align: "left" | "center" | "right";
  sortable?: boolean;
}

export const PENDING_COLUMN_META: Record<PendingColumnId, PendingColumnMeta> = {
  patient: { id: "patient", label: "Paciente", align: "left" },
  dni: { id: "dni", label: "DNI", align: "left" },
  bed: { id: "bed", label: "Cama", align: "left", sortable: true },
  dischargeDate: {
    id: "dischargeDate",
    label: "Fecha de alta",
    align: "center",
    sortable: true,
  },
  side: { id: "side", label: "Lado", align: "center" },
  studyCount: {
    id: "studyCount",
    label: "Lab / Imagen",
    align: "center",
    sortable: true,
  },
  status: { id: "status", label: "Estado", align: "left" },
  actions: { id: "actions", label: "Acciones", align: "center" },
};

const VALID_COLUMN_IDS = new Set<string>(DEFAULT_COLUMN_ORDER);

export function normalizeColumnOrder(candidate: unknown): PendingColumnId[] {
  if (!Array.isArray(candidate)) {
    return [...DEFAULT_COLUMN_ORDER];
  }
  const seen = new Set<PendingColumnId>();
  const valid: PendingColumnId[] = [];
  for (const item of candidate) {
    if (typeof item === "string" && VALID_COLUMN_IDS.has(item)) {
      const colId = item as PendingColumnId;
      if (!seen.has(colId)) {
        seen.add(colId);
        valid.push(colId);
      }
    }
  }
  for (let i = 0; i < DEFAULT_COLUMN_ORDER.length; i += 1) {
    const fallback = DEFAULT_COLUMN_ORDER[i];
    if (seen.has(fallback)) continue;
    let insertIndex = 0;
    for (let j = i - 1; j >= 0; j -= 1) {
      const prevIdx = valid.indexOf(DEFAULT_COLUMN_ORDER[j]);
      if (prevIdx !== -1) {
        insertIndex = prevIdx + 1;
        break;
      }
    }
    valid.splice(insertIndex, 0, fallback);
    seen.add(fallback);
  }
  return valid;
}

export function reorderColumns(
  order: readonly PendingColumnId[],
  sourceId: PendingColumnId,
  targetId: PendingColumnId,
): PendingColumnId[] {
  if (sourceId === targetId) return [...order];
  const next = [...order];
  const fromIndex = next.indexOf(sourceId);
  const toIndex = next.indexOf(targetId);
  if (fromIndex === -1 || toIndex === -1) return next;
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function isDefaultColumnOrder(
  order: readonly PendingColumnId[],
): boolean {
  if (order.length !== DEFAULT_COLUMN_ORDER.length) return false;
  return order.every((col, index) => col === DEFAULT_COLUMN_ORDER[index]);
}

export function loadColumnOrder(): PendingColumnId[] {
  if (typeof window === "undefined") return [...DEFAULT_COLUMN_ORDER];
  try {
    const raw = window.localStorage.getItem(PENDING_COLUMNS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_COLUMN_ORDER];
    return normalizeColumnOrder(JSON.parse(raw));
  } catch {
    return [...DEFAULT_COLUMN_ORDER];
  }
}

export function saveColumnOrder(order: readonly PendingColumnId[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PENDING_COLUMNS_STORAGE_KEY,
      JSON.stringify(order),
    );
  } catch {
    // Ignorar errores de almacenamiento
  }
}
