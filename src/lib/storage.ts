import { splitLegacyLastName } from "@/lib/patient";
import type { AppStoreState } from "@/lib/seedData";
import { INITIAL_HOSPITAL_BEDS, INITIAL_SEED_DATA } from "@/lib/seedData";
import {
  DEFAULT_THEME_CONFIG,
  isValidColorMode,
  isValidFontSize,
  isValidHexColor,
  isValidThemePreset,
  THEME_STORAGE_KEY,
} from "@/lib/themes";
import type { Patient } from "@/types/patient";
import type { ThemeConfig } from "@/types/theme";

export const APP_STORE_STORAGE_KEY = "lista-pendientes:store:v1";
const DEMO_SEED_MIGRATION_KEY = "lista-pendientes:demo-seed:v2";
const SIDE_SEED_MIGRATION_KEY = "lista-pendientes:side-seed:v3";
const HCL_SEED_MIGRATION_KEY = "lista-pendientes:hcl-seed:v4";
const LAB_SEED_MIGRATION_KEY = "lista-pendientes:lab-seed:v5";
const DEMOGRAPHICS_SEED_MIGRATION_KEY = "lista-pendientes:demographics-seed:v6";
const PATIENTS_2025_SEED_MIGRATION_KEY =
  "lista-pendientes:2025-patients-seed:v7";
const BEDS_600_SEED_MIGRATION_KEY = "lista-pendientes:beds-600:v9";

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

function applyOneTimeDemographicsBackfill(state: AppStoreState): AppStoreState {
  if (typeof window === "undefined") return state;
  try {
    const alreadyMigrated =
      window.localStorage.getItem(DEMOGRAPHICS_SEED_MIGRATION_KEY) === "1";

    const seedById = new Map(
      INITIAL_SEED_DATA.patients.map((patient) => [patient.id, patient]),
    );

    let changed = false;
    const nextPatients = state.patients.map((rawPatient) => {
      const legacy = rawPatient as Patient & { lastName?: string };
      let next: Patient = rawPatient;

      if (
        legacy.lastName &&
        (!legacy.paternalLastName || !legacy.maternalLastName)
      ) {
        const split = splitLegacyLastName(legacy.lastName);
        next = {
          ...next,
          paternalLastName: next.paternalLastName || split.paternalLastName,
          maternalLastName: next.maternalLastName || split.maternalLastName,
        };
        changed = true;
      }

      if (!alreadyMigrated) {
        const seed = seedById.get(next.id);
        if (seed) {
          next = {
            ...next,
            admissionDate: next.admissionDate ?? seed.admissionDate,
            birthDate: next.birthDate ?? seed.birthDate,
            race: next.race ?? seed.race,
            occupation: next.occupation ?? seed.occupation,
            maritalStatus: next.maritalStatus ?? seed.maritalStatus,
            address: next.address ?? seed.address,
            sex: next.sex ?? seed.sex,
          };
          changed = true;
        }
      }

      return next;
    });

    if (!changed && alreadyMigrated) {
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
    window.localStorage.setItem(DEMOGRAPHICS_SEED_MIGRATION_KEY, "1");
    return migratedState;
  } catch {
    return state;
  }
}

function applyOneTime2025PatientsBackfill(state: AppStoreState): AppStoreState {
  if (typeof window === "undefined") return state;
  try {
    if (window.localStorage.getItem(PATIENTS_2025_SEED_MIGRATION_KEY) === "1") {
      return state;
    }

    const existingIds = new Set(state.patients.map((patient) => patient.id));
    const seed2025 = INITIAL_SEED_DATA.patients.filter(
      (patient) =>
        patient.admissionDate?.startsWith("2025") &&
        !existingIds.has(patient.id),
    );

    if (seed2025.length === 0) {
      window.localStorage.setItem(PATIENTS_2025_SEED_MIGRATION_KEY, "1");
      return state;
    }

    const migratedState: AppStoreState = {
      ...state,
      patients: [...state.patients, ...seed2025],
    };

    window.localStorage.setItem(
      APP_STORE_STORAGE_KEY,
      JSON.stringify(migratedState),
    );
    window.localStorage.setItem(PATIENTS_2025_SEED_MIGRATION_KEY, "1");
    return migratedState;
  } catch {
    return state;
  }
}

function applyOneTimeBeds600Backfill(state: AppStoreState): AppStoreState {
  if (typeof window === "undefined") return state;
  try {
    if (window.localStorage.getItem(BEDS_600_SEED_MIGRATION_KEY) === "1") {
      return state;
    }

    const seedById = new Map(
      INITIAL_SEED_DATA.patients.map((patient) => [patient.id, patient]),
    );
    const validBedLabels = new Set(
      INITIAL_HOSPITAL_BEDS.map((bed) => bed.label.toLowerCase()),
    );
    const usedLabels = new Set<string>();

    const nextPatients = state.patients.map((patient) => {
      if (validBedLabels.has(patient.bedNumber.toLowerCase())) {
        usedLabels.add(patient.bedNumber.toLowerCase());
        return patient;
      }
      const seed = seedById.get(patient.id);
      if (seed && !usedLabels.has(seed.bedNumber.toLowerCase())) {
        usedLabels.add(seed.bedNumber.toLowerCase());
        return {
          ...patient,
          bedNumber: seed.bedNumber,
          side: seed.side,
        };
      }
      const targetSide = patient.side ?? "A";
      const fallbackBed =
        INITIAL_HOSPITAL_BEDS.find(
          (b) =>
            b.side === targetSide && !usedLabels.has(b.label.toLowerCase()),
        ) ??
        INITIAL_HOSPITAL_BEDS.find(
          (b) => !usedLabels.has(b.label.toLowerCase()),
        );
      if (fallbackBed) {
        usedLabels.add(fallbackBed.label.toLowerCase());
        return {
          ...patient,
          bedNumber: fallbackBed.label,
          side: fallbackBed.side,
        };
      }
      return patient;
    });

    const migratedState: AppStoreState = {
      ...state,
      patients: nextPatients,
      beds: INITIAL_HOSPITAL_BEDS,
    };

    window.localStorage.setItem(
      APP_STORE_STORAGE_KEY,
      JSON.stringify(migratedState),
    );
    window.localStorage.setItem(BEDS_600_SEED_MIGRATION_KEY, "1");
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
      window.localStorage.setItem(DEMOGRAPHICS_SEED_MIGRATION_KEY, "1");
      window.localStorage.setItem(PATIENTS_2025_SEED_MIGRATION_KEY, "1");
      window.localStorage.setItem(BEDS_600_SEED_MIGRATION_KEY, "1");
      return INITIAL_SEED_DATA;
    }
    const parsed = JSON.parse(raw) as Partial<AppStoreState>;
    if (!Array.isArray(parsed.patients) || !Array.isArray(parsed.tasks)) {
      return INITIAL_SEED_DATA;
    }
    return applyOneTimeBeds600Backfill(
      applyOneTime2025PatientsBackfill(
        applyOneTimeDemographicsBackfill(
          applyOneTimeLabBackfill(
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
                  epicrisisRecords:
                    parsed.epicrisisRecords &&
                    typeof parsed.epicrisisRecords === "object"
                      ? parsed.epicrisisRecords
                      : {},
                  hcIngresoRecords: (() => {
                    const existing =
                      parsed.hcIngresoRecords &&
                      typeof parsed.hcIngresoRecords === "object"
                        ? parsed.hcIngresoRecords
                        : {};
                    if (
                      Object.keys(existing).length === 0 &&
                      typeof window !== "undefined" &&
                      !window.localStorage.getItem("ssc:hc-template-seeded")
                    ) {
                      window.localStorage.setItem(
                        "ssc:hc-template-seeded",
                        "1",
                      );
                      return INITIAL_SEED_DATA.hcIngresoRecords ?? {};
                    }
                    return existing;
                  })(),
                  beds:
                    Array.isArray(parsed.beds) &&
                    parsed.beds.every(
                      (item) =>
                        typeof item === "object" &&
                        item !== null &&
                        "label" in item &&
                        "side" in item,
                    )
                      ? parsed.beds
                      : INITIAL_HOSPITAL_BEDS,
                }),
              ),
            ),
          ),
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
