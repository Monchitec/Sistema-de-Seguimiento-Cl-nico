import type {
  ColorMode,
  FontSizeScale,
  ThemeConfig,
  ThemePresetId,
  ThemePresetMeta,
} from "@/types/theme";

export const THEME_STORAGE_KEY = "lista-pendientes:theme:v1";

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  preset: "clinical-blue",
  mode: "light",
  customPrimary: null,
  rowDensity: "states",
  fontSize: "default",
};

export const THEME_PRESETS: readonly ThemePresetMeta[] = [
  {
    id: "clinical-blue",
    name: "Azul Clínico",
    description: "Royal Blue estándar (Por defecto)",
    swatchHex: "#2563EB",
  },
  {
    id: "teal-care",
    name: "Verde Agua Clínico",
    description: "Sereno, hospitalario y equilibrado",
    swatchHex: "#0D9488",
  },
  {
    id: "indigo-ward",
    name: "Índigo Guardia",
    description: "Sobrio para turnos prolongados",
    swatchHex: "#4F46E5",
  },
  {
    id: "emerald-pulse",
    name: "Esmeralda Sereno",
    description: "Limpio, orgánico y descansado",
    swatchHex: "#059669",
  },
  {
    id: "rose-soft",
    name: "Rosa Clínico Suave",
    description: "Cálido, expresivo y legible",
    swatchHex: "#BE185D",
  },
  {
    id: "slate-minimal",
    name: "Grafito Minimal",
    description: "Neutro de mínima distracción",
    swatchHex: "#334155",
  },
];

const VALID_PRESETS = new Set<string>(THEME_PRESETS.map((item) => item.id));

export function isValidThemePreset(value: unknown): value is ThemePresetId {
  return typeof value === "string" && VALID_PRESETS.has(value);
}

export function isValidColorMode(value: unknown): value is ColorMode {
  return value === "light" || value === "dark";
}

export function isValidHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

export function isValidFontSize(value: unknown): value is FontSizeScale {
  return value === "default" || value === "compact";
}

export function applyThemeToDocument(config: ThemeConfig): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", config.preset);
  root.setAttribute("data-mode", config.mode);
  root.setAttribute("data-font-size", config.fontSize);

  if (config.customPrimary && isValidHexColor(config.customPrimary)) {
    root.style.setProperty("--primary", config.customPrimary);
    root.style.setProperty("--primary-hover", config.customPrimary);
    root.style.setProperty("--ring", config.customPrimary);
  } else {
    root.style.removeProperty("--primary");
    root.style.removeProperty("--primary-hover");
    root.style.removeProperty("--ring");
  }
}

export function getPresetSwatch(preset: ThemePresetId): string {
  return (
    THEME_PRESETS.find((item) => item.id === preset)?.swatchHex ?? "#2563EB"
  );
}

export const THEME_BOOTSTRAP_SCRIPT = `
(function(){
  try {
    var raw = window.localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    var root = document.documentElement;
    if (!raw) {
      root.setAttribute("data-theme", "clinical-blue");
      root.setAttribute("data-mode", "light");
      return;
    }
    var cfg = JSON.parse(raw);
    var preset = typeof cfg.preset === "string" ? cfg.preset : "clinical-blue";
    var mode = cfg.mode === "dark" ? "dark" : "light";
    root.setAttribute("data-theme", preset);
    root.setAttribute("data-mode", mode);
    if (typeof cfg.customPrimary === "string" && /^#[0-9a-fA-F]{6}$/.test(cfg.customPrimary)) {
      root.style.setProperty("--primary", cfg.customPrimary);
      root.style.setProperty("--primary-hover", cfg.customPrimary);
      root.style.setProperty("--ring", cfg.customPrimary);
    }
  } catch (e) {}
})();
`;
