import type { RowDensity } from "@/types/pending";

export type ThemePresetId =
  | "clinical-blue"
  | "teal-care"
  | "indigo-ward"
  | "emerald-pulse"
  | "rose-soft"
  | "slate-minimal";

export type ColorMode = "light" | "dark";

export type FontSizeScale = "default" | "compact";

export interface ThemePresetMeta {
  id: ThemePresetId;
  name: string;
  description: string;
  swatchHex: string;
}

export interface ThemeConfig {
  preset: ThemePresetId;
  mode: ColorMode;
  customPrimary: string | null;
  rowDensity: RowDensity;
  fontSize: FontSizeScale;
}
