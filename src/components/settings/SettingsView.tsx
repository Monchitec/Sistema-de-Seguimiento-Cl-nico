"use client";

import { useState } from "react";
import {
  BedDouble,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Type,
} from "lucide-react";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { Input } from "@/components/shared/ui/Input";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/cn";
import { getPresetSwatch, THEME_PRESETS } from "@/lib/themes";
import type { PatientSide } from "@/types/patient";

export function SettingsView() {
  const {
    config,
    setMode,
    setPreset,
    setCustomPrimary,
    setRowDensity,
    setFontSize,
    resetAppearance,
  } = useTheme();
  const { beds, addBed, removeBed, resetDemoData } = usePendingStore();
  const [activeTab, setActiveTab] = useState<"appearance" | "beds">(
    "appearance",
  );
  const [newBedInput, setNewBedInput] = useState("");
  const [newBedSide, setNewBedSide] = useState<PatientSide>("A");

  const bedsSideA = beds.filter((bed) => bed.side === "A");
  const bedsSideZ = beds.filter((bed) => bed.side === "Z");

  const pickerValue = config.customPrimary ?? getPresetSwatch(config.preset);

  return (
    <section aria-label="Ajustes de apariencia y sistema" className="space-y-4">
      <div
        role="tablist"
        aria-label="Secciones de ajustes"
        className="border-border bg-card inline-flex flex-wrap items-center gap-1 rounded-2xl border p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "appearance"}
          onClick={() => setActiveTab("appearance")}
          className={cn(
            "focus-visible:ring-primary cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none sm:text-sm",
            activeTab === "appearance"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          Apariencia y Sistema
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "beds"}
          onClick={() => setActiveTab("beds")}
          className={cn(
            "focus-visible:ring-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none sm:text-sm",
            activeTab === "beds"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <BedDouble className="h-4 w-4 shrink-0" strokeWidth={1.85} />
          <span>Gestión de Camas</span>
        </button>
      </div>

      {activeTab === "appearance" ? (
        <>
          {/* Modo Claro / Modo Oscuro */}
          <Card className="space-y-3 p-5">
            <div>
              <h2 className="text-foreground text-base font-bold">
                Modo de Pantalla
              </h2>
              <p className="text-muted-foreground text-xs">
                Elige entre iluminación clara para consultorio o Modo Guardia
                oscuro para turnos nocturnos.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={config.mode === "light"}
                onClick={() => setMode("light")}
                className={cn(
                  "flex cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors",
                  "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                  config.mode === "light"
                    ? "border-primary bg-primary-soft"
                    : "border-border bg-muted hover:bg-card-hover",
                )}
              >
                <div className="bg-primary-soft text-primary border-primary-border flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
                  <Sun className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="text-foreground text-sm font-bold">
                    Modo Claro
                  </div>
                  <div className="text-muted-foreground text-xs">
                    Lienzo clínico neutral (Por defecto)
                  </div>
                </div>
              </button>

              <button
                type="button"
                aria-pressed={config.mode === "dark"}
                onClick={() => setMode("dark")}
                className={cn(
                  "flex cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors",
                  "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                  config.mode === "dark"
                    ? "border-primary bg-primary-soft"
                    : "border-border bg-muted hover:bg-card-hover",
                )}
              >
                <div className="bg-primary-soft text-primary border-primary-border flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
                  <Moon className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="text-foreground text-sm font-bold">
                    Modo Oscuro (Modo Guardia)
                  </div>
                  <div className="text-muted-foreground text-xs">
                    Midnight Obsidian para reducir fatiga visual
                  </div>
                </div>
              </button>
            </div>
          </Card>

          {/* Tamaño de Letra del Sistema */}
          <Card className="space-y-3 p-5">
            <div>
              <h2 className="text-foreground text-base font-bold">
                Tamaño de Letra del Sistema
              </h2>
              <p className="text-muted-foreground text-xs">
                Se aplica de forma uniforme en Lista de Pacientes, Información
                Familiar e Interacciones y Reportes.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={config.fontSize === "default"}
                onClick={() => setFontSize("default")}
                className={cn(
                  "flex cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors",
                  "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                  config.fontSize === "default"
                    ? "border-primary bg-primary-soft"
                    : "border-border bg-muted hover:bg-card-hover",
                )}
              >
                <div className="bg-primary-soft text-primary border-primary-border flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
                  <Type className="h-5 w-5" strokeWidth={1.85} />
                </div>
                <div>
                  <div className="text-foreground text-sm font-bold">
                    Grande (Por defecto)
                  </div>
                  <div className="text-muted-foreground text-xs">
                    Lectura ampliada en todos los módulos
                  </div>
                </div>
              </button>

              <button
                type="button"
                aria-pressed={config.fontSize === "compact"}
                onClick={() => setFontSize("compact")}
                className={cn(
                  "flex cursor-pointer items-center gap-3.5 rounded-2xl border p-4 text-left transition-colors",
                  "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                  config.fontSize === "compact"
                    ? "border-primary bg-primary-soft"
                    : "border-border bg-muted hover:bg-card-hover",
                )}
              >
                <div className="bg-primary-soft text-primary border-primary-border flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border">
                  <Type className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <div className="text-foreground text-sm font-bold">
                    Estándar (-2 puntos)
                  </div>
                  <div className="text-muted-foreground text-xs">
                    Tamaño compacto clásico en todos los módulos
                  </div>
                </div>
              </button>
            </div>
          </Card>

          {/* Paletas Temáticas Globales */}
          <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-foreground text-base font-bold">
                  Temática de Color Global
                </h2>
                <p className="text-muted-foreground text-xs">
                  Actualiza los tokens globales del sistema conservando intacto
                  el significado de los estados clínicos.
                </p>
              </div>
              <div className="border-border bg-muted flex items-center gap-2 rounded-xl border px-3 py-1.5">
                <label
                  htmlFor="custom-primary-color"
                  className="text-muted-foreground text-xs font-medium"
                >
                  Color personalizado:
                </label>
                <input
                  id="custom-primary-color"
                  type="color"
                  value={pickerValue}
                  onChange={(event) => setCustomPrimary(event.target.value)}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                />
                <button
                  type="button"
                  onClick={resetAppearance}
                  className="text-primary cursor-pointer text-xs font-semibold hover:underline"
                >
                  Restablecer
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {THEME_PRESETS.map((preset) => {
                const selected =
                  config.preset === preset.id && !config.customPrimary;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPreset(preset.id)}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors",
                      "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                      selected
                        ? "border-primary bg-primary-soft"
                        : "border-border bg-muted hover:bg-card-hover",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="border-border h-8 w-8 shrink-0 rounded-xl border"
                      style={{ backgroundColor: preset.swatchHex }}
                    />
                    <span className="min-w-0">
                      <span className="text-foreground block truncate text-sm font-bold">
                        {preset.name}
                      </span>
                      <span className="text-muted-foreground block truncate text-xs">
                        {preset.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Densidad y Vista previa de estados semánticos */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="space-y-3 p-5">
              <div>
                <h2 className="text-foreground text-base font-bold">
                  Densidad de Lista de Pacientes
                </h2>
                <p className="text-muted-foreground text-xs">
                  Define cómo se muestran los pendientes en la tabla principal
                  antes de pulsar Ver.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={config.rowDensity === "states"}
                  onClick={() => setRowDensity("states")}
                  className={cn(
                    "cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors",
                    config.rowDensity === "states"
                      ? "border-primary-border bg-primary-soft text-primary"
                      : "border-border bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  Ver Lista (Más compacto)
                </button>
                <button
                  type="button"
                  aria-pressed={config.rowDensity === "quick"}
                  onClick={() => setRowDensity("quick")}
                  className={cn(
                    "cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors",
                    config.rowDensity === "quick"
                      ? "border-primary-border bg-primary-soft text-primary"
                      : "border-border bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  Tarjetas (Con volteo interactivo)
                </button>
              </div>
            </Card>

            <Card className="space-y-3 p-5">
              <div>
                <h2 className="text-foreground text-base font-bold">
                  Estados Semánticos Fijos
                </h2>
                <p className="text-muted-foreground text-xs">
                  Conservan su lectura clínica en cualquier tema o modo visual:
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="pending">Pendiente</Badge>
                <Badge variant="progress">En proceso</Badge>
                <Badge variant="done">Finalizado</Badge>
                <Badge variant="success">Informado</Badge>
                <Badge variant="alert">No informado</Badge>
              </div>
            </Card>
          </div>
        </>
      ) : (
        /* Gestión de Camas */
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-foreground text-base font-bold">
                Gestión de Camas
              </h2>
              <p className="text-muted-foreground text-xs">
                Registra la lista de camas para seleccionarlas rápidamente al
                registrar o editar pacientes.
              </p>
            </div>
            <Badge variant="primary" className="tabular-nums">
              {beds.length} {beds.length === 1 ? "cama" : "camas"}
            </Badge>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!newBedInput.trim()) return;
              addBed(newBedInput, newBedSide);
              setNewBedInput("");
            }}
            className="flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <Input
              value={newBedInput}
              onChange={(event) => setNewBedInput(event.target.value)}
              placeholder="Ej. 611 o Cama 611"
              aria-label="Nueva cama"
              className="flex-1 tabular-nums"
            />
            <div
              role="radiogroup"
              aria-label="Seleccionar lado de la cama"
              className="border-border bg-muted grid grid-cols-2 gap-1 rounded-xl border p-1 sm:w-44"
            >
              {(["A", "Z"] as const).map((sideOption) => {
                const selected = newBedSide === sideOption;
                return (
                  <button
                    key={sideOption}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setNewBedSide(sideOption)}
                    className={cn(
                      "focus-visible:ring-primary cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none",
                      selected
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Lado {sideOption}
                  </button>
                );
              })}
            </div>
            <Button type="submit" size="sm" className="min-h-10">
              <Plus className="h-4 w-4" strokeWidth={1.85} />
              <span>Agregar cama</span>
            </Button>
          </form>

          {beds.length === 0 ? (
            <div className="border-border bg-muted/50 text-muted-foreground rounded-xl border border-dashed px-4 py-5 text-center text-xs">
              No hay camas registradas. Agrega una arriba para usarla en el
              registro de pacientes.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {(
                [
                  { side: "A" as const, title: "Lado A", items: bedsSideA },
                  { side: "Z" as const, title: "Lado Z", items: bedsSideZ },
                ] as const
              ).map((group) => (
                <div
                  key={group.side}
                  className="border-border bg-muted/40 space-y-2.5 rounded-2xl border p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-foreground text-xs font-bold tracking-wide uppercase">
                      {group.title}
                    </h3>
                    <Badge variant="neutral" className="tabular-nums">
                      {group.items.length}{" "}
                      {group.items.length === 1 ? "cama" : "camas"}
                    </Badge>
                  </div>

                  {group.items.length === 0 ? (
                    <div className="border-border bg-card text-muted-foreground rounded-xl border border-dashed px-3 py-4 text-center text-xs">
                      Sin camas en {group.title}.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {group.items.map((bed) => (
                        <div
                          key={bed.id}
                          className="border-border bg-card flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2"
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            <BedDouble
                              className="text-primary h-3.5 w-3.5 shrink-0"
                              strokeWidth={1.85}
                            />
                            <span className="text-foreground truncate text-xs font-bold tabular-nums">
                              {bed.label}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeBed(bed.id)}
                            aria-label={`Eliminar ${bed.label}`}
                            className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary cursor-pointer rounded-lg p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              strokeWidth={1.85}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Restaurar datos de demostración */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-foreground text-sm font-bold">
            Datos locales de demostración
          </h2>
          <p className="text-muted-foreground text-xs">
            Restablece los pacientes, pendientes y reportes de prueba guardados
            en este navegador.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={resetDemoData}>
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Restaurar datos demo</span>
        </Button>
      </Card>
    </section>
  );
}
