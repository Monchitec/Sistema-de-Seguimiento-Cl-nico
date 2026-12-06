import type { AppStoreState } from "@/lib/seedData";
import { INITIAL_SEED_DATA } from "@/lib/seedData";
import {
  DEFAULT_THEME_CONFIG,
  isValidColorMode,
  isValidFontSize,
  isValidHexColor,
  isValidThemePreset,
  THEME_STORAGE_KEY,
} from "@/lib/themes";
import type { ThemeConfig } from "@/types/theme";

export const APP_STORE_STORAGE_KEY = "lista-pendientes:store:v1";
const DEMO_SEED_MIGRATION_KEY = "lista-pendientes:demo-seed:v2";
const SIDE_SEED_MIGRATION_KEY = "lista-pendientes:side-seed:v3";
const HCL_SEED_MIGRATION_KEY = "lista-pendientes:hcl-seed:v4";
const LAB_SEED_MIGRATION_KEY = "lista-pendientes:lab-seed:v5";

function applyOneTimeDemoBackfill(state: AppStoreState): AppStoreState {
  if (typeof window === "undefined") return state;
  try {
    if (window.localStorage.getItem(DEMO_SEED_MIGRATION_KEY) === "1") {
      return state;
    }

    const seedPhoneById = new Map(
      INITIAL_SEED_DATA.patients
        .filter((patient) => Boolean(patient.phone))
        .map((patient) => [patient.id, patient.phone]),
    );

    const seedAttachmentsByTaskId = new Map(
      INITIAL_SEED_DATA.tasks
        .filter((task) => task.attachments && task.attachments.length > 0)
        .map((task) => [task.id, task.attachments]),
    );

    const nextPatients = state.patients.map((patient) => {
      if (patient.phone) return patient;
      const seedPhone = seedPhoneById.get(patient.id);
      return seedPhone ? { ...patient, phone: seedPhone } : patient;
    });

    const nextTasks = state.tasks.map((task) => {
      if (task.attachments && task.attachments.length > 0) return task;
      const seedAttachments = seedAttachmentsByTaskId.get(task.id);
      return seedAttachments ? { ...task, attachments: seedAttachments } : task;
    });

    const migratedState: AppStoreState = {
      ...state,
      patients: nextPatients,
      tasks: nextTasks,
    };

    window.localStorage.setItem(
      APP_STORE_STORAGE_KEY,
      JSON.stringify(migratedState),
    );
    window.localStorage.setItem(DEMO_SEED_MIGRATION_KEY, "1");
    return migratedState;
  } catch {
    return state;
  }
}

function applyOneTimeSideBackfill(state: AppStoreState): AppStoreState {
  if (typeof window === "undefined") return state;
  try {
    const alreadyMigrated =
      window.localStorage.getItem(SIDE_SEED_MIGRATION_KEY) === "1";

    const seedSideById = new Map(
      INITIAL_SEED_DATA.patients
        .filter((patient) => Boolean(patient.side))
        .map((patient) => [patient.id, patient.side]),
    );

    let changed = !alreadyMigrated;
    const nextPatients = state.patients.map((patient) => {
      if ((patient.side as string | undefined) === "B") {
        changed = true;
        return { ...patient, side: "Z" as const };
      }
      if (!alreadyMigrated && !patient.side) {
        const seedSide = seedSideById.get(patient.id);
        if (seedSide) {
          changed = true;
          return { ...patient, side: seedSide };
        }
      }
      return patient;
    });

    if (!changed) {
      return state;
    }

    const migratedState: AppStoreState = {
      ...state,
      patients: nextPatients,
    };

    window.localStorage.setItem(
      APP_STORE_STORAGE_KEY,
      JSON.stringify(migratedState),
    );
    window.localStorage.setItem(SIDE_SEED_MIGRATION_KEY, "1");
    return migratedState;
  } catch {
    return state;
  }
}

function applyOneTimeHclBackfill(state: AppStoreState): AppStoreState {
  if (typeof window === "undefined") return state;
  try {
    if (window.localStorage.getItem(HCL_SEED_MIGRATION_KEY) === "1") {
      return state;
    }

    const nextPatients = state.patients.map((patient) => {
      const digits = patient.dni.replace(/\D/g, "");
      const hcl = (digits || patient.dni).slice(0, 5);
      return hcl !== patient.dni ? { ...patient, dni: hcl } : patient;
    });

    const migratedState: AppStoreState = {
      ...state,
      patients: nextPatients,
    };

    window.localStorage.setItem(
      APP_STORE_STORAGE_KEY,
      JSON.stringify(migratedState),
    );
    window.localStorage.setItem(HCL_SEED_MIGRATION_KEY, "1");
    return migratedState;
  } catch {
    return state;
  }
}

function applyOneTimeLabBackfill(state: AppStoreState): AppStoreState {
  if (typeof window === "undefined") return state;
  try {
    if (window.localStorage.getItem(LAB_SEED_MIGRATION_KEY) === "1") {
      return state;
    }

    const existingIds = new Set(state.patients.map((patient) => patient.id));
    const seedLabs = INITIAL_SEED_DATA.labRecords.filter((record) =>
      existingIds.has(record.patientId),
    );
    const nextLabRecords =
      state.labRecords.length > 0 ? state.labRecords : seedLabs;

    const migratedState: AppStoreState = {
      ...state,
      labRecords: nextLabRecords,
    };

    window.localStorage.setItem(
      APP_STORE_STORAGE_KEY,
      JSON.stringify(migratedState),
    );
    window.localStorage.setItem(LAB_SEED_MIGRATION_KEY, "1");
    return migratedState;
  } catch {
    return state;
  }
}

export function loadAppStoreState(): AppStoreState {
  if (typeof window === "undefined") return INITIAL_SEED_DATA;
  try {
    const raw = window.localStorage.getItem(APP_STORE_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(DEMO_SEED_MIGRATION_KEY, "1");
      window.localStorage.setItem(SIDE_SEED_MIGRATION_KEY, "1");
      window.localStorage.setItem(HCL_SEED_MIGRATION_KEY, "1");
      window.localStorage.setItem(LAB_SEED_MIGRATION_KEY, "1");
      return INITIAL_SEED_DATA;
    }
    const parsed = JSON.parse(raw) as Partial<AppStoreState>;
    if (!Array.isArray(parsed.patients) || !Array.isArray(parsed.tasks)) {
      return INITIAL_SEED_DATA;
    }
    return applyOneTimeLabBackfill(
      applyOneTimeHclBackfill(
        applyOneTimeSideBackfill(
          applyOneTimeDemoBackfill({
            patients: parsed.patients,
            tasks: parsed.tasks,
            familyRecords: parsed.familyRecords ?? {},
            reports: Array.isArray(parsed.reports) ? parsed.reports : [],
            labRecords: Array.isArray(parsed.labRecords)
              ? parsed.labRecords
              : [],
          }),
        ),
      ),
    );
  } catch {
    return INITIAL_SEED_DATA;
  }
}

export function saveAppStoreState(state: AppStoreState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APP_STORE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar cuotas de almacenamiento llenas o modo privado restrictivo
  }
}

export function loadThemeConfig(): ThemeConfig {
  if (typeof window === "undefined") return DEFAULT_THEME_CONFIG;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ThemeConfig>;
    return {
      preset: isValidThemePreset(parsed.preset)
        ? parsed.preset
        : DEFAULT_THEME_CONFIG.preset,
      mode: isValidColorMode(parsed.mode)
        ? parsed.mode
        : DEFAULT_THEME_CONFIG.mode,
      customPrimary: isValidHexColor(parsed.customPrimary)
        ? parsed.customPrimary
        : null,
      rowDensity:
        parsed.rowDensity === "quick" || parsed.rowDensity === "states"
          ? parsed.rowDensity
          : DEFAULT_THEME_CONFIG.rowDensity,
      fontSize: isValidFontSize(parsed.fontSize)
        ? parsed.fontSize
        : DEFAULT_THEME_CONFIG.fontSize,
    };
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

export function saveThemeConfig(config: ThemeConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignorar errores de almacenamiento
  }
}
