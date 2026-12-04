import type { AppStoreState } from "@/lib/seedData";
import { INITIAL_SEED_DATA } from "@/lib/seedData";
import {
  DEFAULT_THEME_CONFIG,
  isValidColorMode,
  isValidHexColor,
  isValidThemePreset,
  THEME_STORAGE_KEY,
} from "@/lib/themes";
import type { ThemeConfig } from "@/types/theme";

export const APP_STORE_STORAGE_KEY = "lista-pendientes:store:v1";

export function loadAppStoreState(): AppStoreState {
  if (typeof window === "undefined") return INITIAL_SEED_DATA;
  try {
    const raw = window.localStorage.getItem(APP_STORE_STORAGE_KEY);
    if (!raw) return INITIAL_SEED_DATA;
    const parsed = JSON.parse(raw) as Partial<AppStoreState>;
    if (!Array.isArray(parsed.patients) || !Array.isArray(parsed.tasks)) {
      return INITIAL_SEED_DATA;
    }
    return {
      patients: parsed.patients,
      tasks: parsed.tasks,
      familyRecords: parsed.familyRecords ?? {},
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };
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
