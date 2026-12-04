"use client";

import { useContext } from "react";
import { ThemeContext } from "@/components/shared/providers/ThemeProvider";
import type { ThemeContextValue } from "@/components/shared/providers/ThemeProvider";

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme debe usarse dentro de ThemeProvider");
  }
  return ctx;
}
