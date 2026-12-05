"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { loadThemeConfig, saveThemeConfig } from "@/lib/storage";
import { applyThemeToDocument, DEFAULT_THEME_CONFIG } from "@/lib/themes";
import type { RowDensity } from "@/types/pending";
import type {
  ColorMode,
  FontSizeScale,
  ThemeConfig,
  ThemePresetId,
} from "@/types/theme";

export interface ThemeContextValue {
  config: ThemeConfig;
  setPreset: (preset: ThemePresetId) => void;
  setMode: (mode: ColorMode) => void;
  setCustomPrimary: (hex: string | null) => void;
  setRowDensity: (density: RowDensity) => void;
  setFontSize: (fontSize: FontSizeScale) => void;
  resetAppearance: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

let cachedThemeConfig: ThemeConfig | null = null;
const themeListeners = new Set<() => void>();

function getClientThemeSnapshot(): ThemeConfig {
  if (cachedThemeConfig === null) {
    cachedThemeConfig = loadThemeConfig();
  }
  return cachedThemeConfig;
}

function getServerThemeSnapshot(): ThemeConfig {
  return DEFAULT_THEME_CONFIG;
}

function subscribeTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

function updateThemeStore(updater: (prev: ThemeConfig) => ThemeConfig): void {
  const prev = getClientThemeSnapshot();
  const next = updater(prev);
  cachedThemeConfig = next;
  saveThemeConfig(next);
  applyThemeToDocument(next);
  themeListeners.forEach((listener) => listener());
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const config = useSyncExternalStore(
    subscribeTheme,
    getClientThemeSnapshot,
    getServerThemeSnapshot,
  );

  useEffect(() => {
    applyThemeToDocument(config);
  }, [config]);

  const setPreset = useCallback((preset: ThemePresetId) => {
    updateThemeStore((prev) => ({
      ...prev,
      preset,
      customPrimary: null,
    }));
  }, []);

  const setMode = useCallback((mode: ColorMode) => {
    updateThemeStore((prev) => ({
      ...prev,
      mode,
    }));
  }, []);

  const setCustomPrimary = useCallback((customPrimary: string | null) => {
    updateThemeStore((prev) => ({
      ...prev,
      customPrimary,
    }));
  }, []);

  const setRowDensity = useCallback((rowDensity: RowDensity) => {
    updateThemeStore((prev) => ({
      ...prev,
      rowDensity,
    }));
  }, []);

  const setFontSize = useCallback((fontSize: FontSizeScale) => {
    updateThemeStore((prev) => ({
      ...prev,
      fontSize,
    }));
  }, []);

  const resetAppearance = useCallback(() => {
    updateThemeStore(() => DEFAULT_THEME_CONFIG);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      config,
      setPreset,
      setMode,
      setCustomPrimary,
      setRowDensity,
      setFontSize,
      resetAppearance,
    }),
    [
      config,
      setPreset,
      setMode,
      setCustomPrimary,
      setRowDensity,
      setFontSize,
      resetAppearance,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
