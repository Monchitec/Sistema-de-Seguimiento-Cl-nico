---
name: ssc-ui
description: >-
  Identidad visual, sistema de diseño y arquitectura de tokens cromáticos
  globales para el Sistema de Seguimiento Clínico (SSC). Define la paleta Azul Clínico / Royal Blue
  (#2563EB) como tema por defecto con Modo Claro principal, Modo Oscuro opcional
  (Modo Guardia / Midnight Obsidian), temáticas de color intercambiables vía
  data-theme, tokens semánticos del flujo de pendientes (Pendiente, En proceso,
  Finalizado, No informado), reloj/fecha notorio, tipografía tabular y cero
  emojis.
---

# Sistema de Diseño UI — Sistema de Seguimiento Clínico (SSC)

Guía oficial de identidad visual, tokens globales e interacción para el **Sistema de Seguimiento Clínico (SSC)**, diseñada para lectura clínica ágil en sala y guardia.

> **Regla crítica**: El sistema soporta **Modo Claro / Modo Oscuro** y **múltiples paletas temáticas**. Ningún componente debe usar colores fijos de Tailwind (`bg-blue-*`, `bg-slate-*`, `bg-red-*`, `text-white`, `text-black`) ni códigos hexadecimales directos. Todo se consume mediante tokens semánticos globales en `src/app/globals.css`.

---

## 1. Perfil del Producto

- **Nombre del Sistema:** **Sistema de Seguimiento Clínico** (sigla: **SSC**)
- **Ámbito:** Seguimiento operativo de pendientes de pacientes (estudios, procedimientos), estado de información a familiares y reportes/interacciones médicas.
- **Estilo Visual:** *Clinical Clarity & Structured Canvas* — superficies limpias, alta legibilidad en menos de 5 segundos, baja fatiga visual en turnos largos y cero ruido decorativo.
- **Layout Principal:** **Sidebar izquierdo** con los 4 módulos (*Lista de Pacientes*, *Información Familiar*, *Interacciones y Reportes*, *Ajustes*) + **Cabecera superior (`TopHeader`)** limpia con el título **Sistema de Seguimiento Clínico** (**SSC** en móvil) y **fecha y hora notorias** en vivo.

---

## 2. Arquitectura de Tokens Globales (`src/app/globals.css`)

El tema y el modo visual se controlan mediante atributos en el elemento raíz `<html>`:

- `data-theme="clinical-blue" | "teal-care" | "indigo-ward" | "emerald-pulse" | "rose-soft" | "slate-minimal"`
- `data-mode="light" | "dark"`

En Tailwind CSS v4 (`src/app/globals.css`), todas las variables se exponen con `@theme inline` para usarse directamente como utilidades (`bg-background`, `bg-surface`, `bg-card`, `text-foreground`, `bg-primary`, `bg-status-pending-soft`, etc.).

### 2.1 Tokens de Superficies y Acentos Temáticos

| Grupo | Variable CSS | Utilidad Tailwind | Uso |
| :--- | :--- | :--- | :--- |
| **Lienzo** | `--background` | `bg-background` | Fondo general de la aplicación |
| **Superficie** | `--surface` | `bg-surface` | Sidebar izquierdo y barra superior (`TopHeader`) |
| **Tarjetas** | `--card` | `bg-card` | Tarjetas de pacientes, filas, editor y modales |
| **Tarjetas hover** | `--card-hover` | `hover:bg-card-hover` | Hover sutil sobre filas y tarjetas |
| **Texto principal** | `--foreground` | `text-foreground` | Títulos, nombres de pacientes, reloj, notas |
| **Texto secundario** | `--muted-foreground` | `text-muted-foreground` | DNI, etiquetas, fechas de registro, subtítulos |
| **Fondo suave** | `--muted` | `bg-muted` | Fondos de inputs, pills inactivas, bloques auxiliares |
| **Bordes** | `--border` | `border-border` | Divisores, bordes de tarjetas y tablas |
| **Foco** | `--ring` | `ring-ring` | Anillo de foco accesible por teclado |
| **Primario** | `--primary` | `bg-primary`, `text-primary` | Botón principal, navegación activa, controles primarios |
| **Primario hover** | `--primary-hover` | `hover:bg-primary-hover` | Hover sobre acción primaria |
| **Texto sobre primario** | `--primary-foreground` | `text-primary-foreground` | Texto e íconos sobre `bg-primary` |
| **Primario suave** | `--primary-soft` | `bg-primary-soft` | Fondo de elemento de navegación activo y resaltados |
| **Secundario** | `--secondary` | `bg-secondary` | Superficie de botones/chips secundarios |
| **Texto secundario CTA** | `--secondary-foreground` | `text-secondary-foreground` | Texto sobre `bg-secondary` |
| **Acento** | `--accent` | `bg-accent`, `text-accent` | Resaltado informativo complementario al primario |

---

## 3. Paleta por Defecto y Temas Intercambiables

### 3.1 Tema por Defecto: **Azul Clínico (`data-theme="clinical-blue"`)**

Mantiene el **Azul Clínico / Royal Blue (`#2563EB`)** como color primario global, con Modo Claro como predeterminado y Modo Oscuro (*Modo Guardia / Midnight Obsidian*) activable en cualquier momento.

| Token | Modo Claro (`light` — Default) | Modo Oscuro (`dark` — Modo Guardia) | Rol |
| :--- | :--- | :--- | :--- |
| `--background` | `#F4F5F7` | `#0A0D14` | Lienzo general neutral / Midnight Obsidian |
| `--surface` | `#FFFFFF` | `#0E131F` | Sidebar y cabecera superior |
| `--card` | `#FFFFFF` | `#111622` | Tarjetas, filas y editor |
| `--card-hover` | `#F8FAFC` | `#182032` | Hover de filas y tarjetas |
| `--foreground` | `#0F172A` | `#F8FAFC` | Texto principal de alto contraste |
| `--muted` | `#F1F5F9` | `#161B26` | Fondos secundarios y chips neutros |
| `--muted-foreground` | `#475569` | `#94A3B8` | Metadatos, DNI y etiquetas |
| `--border` | `#E2E8F0` | `#1E293B` | Líneas divisorias y bordes |
| `--primary` | `#2563EB` | `#2563EB` | Royal Blue clínico principal |
| `--primary-hover` | `#1D4ED8` | `#3B82F6` | Hover de acción principal |
| `--primary-foreground` | `#FFFFFF` | `#FFFFFF` | Texto sobre primario (WCAG AA+) |
| `--primary-soft` | `#EFF6FF` | `#172554` | Fondo tenue de selección activa |
| `--secondary` | `#EFF6FF` | `#161B26` | Chips y botones secundarios |
| `--secondary-foreground` | `#1E3A8A` | `#F8FAFC` | Texto sobre secundario |
| `--accent` | `#0284C7` | `#38BDF8` | Acento informativo celeste / Sky Blue |
| `--ring` | `#2563EB` | `#38BDF8` | Foco accesible por teclado |

### 3.2 Paletas Temáticas Adicionales (`data-theme`)

Al cambiar de temática desde la cabecera o configuración, se actualizan únicamente los tokens de identidad (`--primary`, `--primary-hover`, `--primary-soft`, `--secondary`, `--secondary-foreground`, `--accent`, `--ring` y matices de superficie si corresponde), preservando siempre el contraste WCAG AA y sin alterar el significado de los estados clínicos:

| Preset (`data-theme`) | Nombre visible | Primario (Claro / Oscuro) | Acento | Personalidad |
| :--- | :--- | :--- | :--- | :--- |
| `clinical-blue` *(Default)* | **Azul Clínico** | `#2563EB` / `#2563EB` (hover `#3B82F6`) | `#0284C7` / `#38BDF8` | Nitidez clínica estándar Royal Blue |
| `teal-care` | **Verde Agua Clínico** | `#0D9488` / `#14B8A6` | `#0284C7` / `#38BDF8` | Sereno, hospitalario y equilibrado |
| `indigo-ward` | **Índigo Guardia** | `#4F46E5` / `#6366F1` | `#2563EB` / `#60A5FA` | Sobrio y enfocado para turnos largos |
| `emerald-pulse` | **Esmeralda Sereno** | `#059669` / `#10B981` | `#0D9488` / `#2DD4BF` | Orgánico, limpio y descansado |
| `rose-soft` | **Rosa Clínico Suave** | `#BE185D` / `#EC4899` | `#9333EA` / `#C084FC` | Cálido, expresivo y legible |
| `slate-minimal` | **Grafito Minimal** | `#334155` / `#CBD5E1` (`fg: #0F172A`) | `#2563EB` / `#60A5FA` | Neutro de mínima distracción |

---

## 4. Tokens Semánticos del Flujo Clínico

Estos tokens mantienen su significado semántico en **todas** las temáticas de color para que el equipo médico reconozca los estados de un vistazo:

| Token (`--status-*` / `*-soft`) | Significado en el Sistema | Modo Claro (Color / Fondo Suave) | Modo Oscuro (Color / Fondo Suave) |
| :--- | :--- | :--- | :--- |
| `status-pending` / `status-pending-soft` | **Pendiente** (ej. *Tomografía* por iniciar) | `#D97706` / `#FEF3C7` | `#F59E0B` / `#451A03` |
| `status-progress` / `status-progress-soft` | **En proceso** (estudio o gestión en curso) | `#0284C7` / `#E0F2FE` | `#38BDF8` / `#082F49` |
| `status-done` / `status-done-soft` | **Finalizado** / **Se informó al familiar** | `#16A34A` / `#DCFCE7` | `#22C55E` / `#052E16` |
| `status-alert` / `status-alert-soft` | **No se informó al familiar** / alerta crítica | `#DC2626` / `#FEE2E2` | `#EF4444` / `#450A0A` |

> **Regla de accesibilidad cromática**: Ningún estado depende únicamente del color; cada badge o check debe acompañarse de etiqueta textual clara e ícono de `lucide-react`.

---

## 5. Proporción Cromática y Tipografía

1. **70% Lienzo Neutro y Tarjetas**: `--background`, `--surface` y `--card` para priorizar lectura clínica sin fatiga.
2. **20% Estructura y Tipografía**: `--foreground` y `--muted-foreground` para jerarquía entre Paciente, Nro. de Cama, DNI y fechas.
3. **10% Acciones y Estados**: `--primary` para navegación y CTAs; tokens `--status-*` exclusivamente para el flujo de pendientes e información familiar.
4. **Tipografía**:
   - Principal: `Geist Sans` (`--font-geist-sans`).
   - Monoespaciada opcional: `Geist Mono` (`--font-geist-mono`) para códigos de `DNI` y `N° Cama`.
   - **Cifras Tabulares Obligatorias (`tabular-nums`)**: aplicar siempre `tabular-nums` en el **reloj y fecha notoria**, `DNI`, `Nro. de Cama`, fechas de pendientes (ej. `03/12/2026`) y contadores de filtros.

---

## 6. Patrones UI por Sección y Módulo

### 6.1 Cabecera con Fecha y Hora Notoria (`TopHeader`)
- Título visible: **Sistema de Seguimiento Clínico** (**SSC** en móvil y sidebar) + subtítulo del módulo activo.
- Bloque destacado de **fecha y hora en vivo**:
  - Hora en formato grande y nítido (`text-lg sm:text-xl font-bold tabular-nums tracking-tight text-foreground`) acompañada de la fecha completa legible (ej. `Jueves, 3 de diciembre de 2026`).
  - Ubicado de forma permanente en la cabecera para ser visible en todos los módulos.
- Sin controles de tema ni modo oscuro en la cabecera para mantener una superficie clínica despejada (estos viven en el módulo **Ajustes**).

### 6.2 Módulo 1 — Lista de Pacientes / Pendientes (`/`)
- **Barra de búsqueda y filtros (`PendingFiltersBar`)**:
  - Input amplio con ícono `Search` para búsqueda dinámica instantánea por **DNI**, **Nombre**, **Apellido** o **Nro. de Cama**.
  - Píldoras de filtro con contadores `tabular-nums`: `Todos`, `Pendiente`, `En proceso`, `Finalizado`.
  - Switch compacto de visualización: **Solo estados** (predeterminado) vs **Detalle rápido**.
- **Tabla Compacta — 1 fila por paciente (`PatientPendingRow`)**:
  - Columnas limpias: **Paciente / DNI**, **Cama**, **Estados** (badges resumidos en modo *Solo estados* o chips con estudio + fecha en *Detalle rápido*) y botón **Ver** con ícono `Eye`.
- **Modal Centrado Profesional (`PatientDetailModal`, `max-w-3xl`)**:
  - Al pulsar **Ver** (o la fila), se abre un modal centrado en pantalla con cabecera del paciente (`Nombre`, `DNI`, `Cama`, estado familiar) y cada pendiente presentando los **3 checks secuenciales en horizontal** (`grid-cols-1 sm:grid-cols-3`) para reducir el scroll vertical:
    1. **Pendiente**: check interactivo con nombre del pendiente (ej. `Tomografía`) y su **fecha al lado** en `tabular-nums`.
    2. **En proceso**: check interactivo **deshabilitado** (`opacity-45 cursor-not-allowed`) hasta marcar *Pendiente*; al marcarlo avanza a *Finalizado*.
    3. **Finalizado**: estado completado en `status-done`.
  - Incluye formulario rápido al pie del modal para añadir un nuevo pendiente directamente al paciente.

### 6.5 Módulo 4 — Ajustes (`/ajustes`)
- Selector de **Modo Claro** (Consultorio) y **Modo Oscuro** (*Modo Guardia / Midnight Obsidian*).
- Cuadrícula de las **6 paletas temáticas globales** (`Azul Clínico` por defecto) + selector de color primario personalizado con botón `Restablecer`.
- Preferencia de densidad por defecto de la Lista de Pacientes y muestra de tokens semánticos fijos.

### 6.3 Módulo 2 — Información Familiar (`/informacion-familiar`)
- Listado con búsqueda rápida mostrando **Nombre del paciente**, `DNI` y **Nro. de Cama**.
- Dos controles tipo check claramente diferenciados y mutuamente excluyentes:
  - **Se informó al familiar**: estilo activo con `bg-status-done-soft border-status-done text-status-done` e ícono `CheckCircle2`.
  - **No se informó al familiar**: estilo activo con `bg-status-alert-soft border-status-alert text-status-alert` e ícono `AlertCircle` / `XCircle`.
- Fecha/hora de última actualización visible en `tabular-nums`.

### 6.4 Módulo 3 — Interacciones y Reportes (`/interacciones-reportes`)
- **Editor de notas del doctor (`RichTextNoteEditor`)**:
  - Barra de herramientas limpia sobre `bg-muted` con botones accesibles (`aria-pressed`, `aria-label`): **Negrita**, *Cursiva*, Subrayado, Lista con viñetas, Lista numerada y Limpiar formato.
  - Selector o indicador visible de **Fecha** del reporte junto al área de redacción (`min-h-40 bg-card border-border rounded-xl`).
  - Botón primario `Guardar reporte` usando `bg-primary text-primary-foreground`.
- **Historial cronológico (`ReportHistoryList`)**:
  - Tarjetas limpias mostrando fecha/hora en `tabular-nums`, paciente vinculado (opcional) y el contenido formateado de la anotación.

---

## 7. Iconografía y Componentes Compartidos

- **Librería oficial de iconos**: `lucide-react` (`strokeWidth={1.75}`).
- **Prohibición estricta de emojis**: cero emojis en navegación, badges, botones, títulos o alertas.
- **Iconos sugeridos por módulo**:
  - Lista de Pacientes: `ClipboardList`, `Clock`, `CheckCircle2`, `Hourglass`, `HardHat`, `Search`
  - Información Familiar: `Users`, `PhoneCall`, `CheckCircle2`, `AlertCircle`
  - Interacciones y Reportes: `FileText`, `Bold`, `Italic`, `Underline`, `List`, `ListOrdered`, `CalendarDays`
  - Tema y cabecera: `Sun`, `Moon`, `Palette`, `Plus`
- **Botones compartidos (`src/components/shared/ui/Button.tsx`)**:
  - *Primario*: `bg-primary hover:bg-primary-hover text-primary-foreground font-semibold rounded-xl px-4 py-2.5 shadow-sm transition-colors`
  - *Secundario*: `bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border rounded-xl px-4 py-2.5`
  - *Ghost*: `text-muted-foreground hover:bg-muted hover:text-foreground rounded-xl px-3 py-2`
  - *Alerta / Peligro*: `bg-status-alert-soft text-status-alert border border-status-alert/30 hover:bg-status-alert/15 rounded-xl px-4 py-2.5`

---

## 8. Checklist de Calidad Pre-Entrega

- [ ] Sin emojis en toda la interfaz (100% `lucide-react`).
- [ ] Cero colores quemados de Tailwind (`bg-blue-*`, `bg-slate-*`, `text-white`, `bg-[#...]`); 100% tokens de `src/app/globals.css`.
- [ ] Tema por defecto **Azul Clínico (`#2563EB`)** en **Modo Claro**, con soporte verificado en **Modo Oscuro** y en al menos una temática adicional.
- [ ] Fecha y hora notorias visibles en cabecera con `tabular-nums` e hidratación SSR segura.
- [ ] Flujo de 3 checks secuenciales (*Pendiente* con fecha → *En proceso* → *Finalizado*) validado con teclado y estados deshabilitados accesibles.
- [ ] Contraste mínimo **4.5:1** (WCAG AA) y diseño responsive (móvil, tablet y escritorio).
- [ ] Estados de carga, vacío y error implementados.
