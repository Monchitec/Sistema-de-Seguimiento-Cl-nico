---
name: app-architecture
description: >-
  Guía de arquitectura para el Sistema de Seguimiento Clínico (SSC), sistema clínico de seguimiento
  de pendientes de pacientes, comunicación con familiares y reportes médicos
  con Next.js 16 (App Router en src/), React 19, TypeScript, React Compiler y
  Tailwind CSS v4. Define el esqueleto de 3 módulos (Lista de Pacientes,
  Información Familiar, Interacciones y Reportes), tokens globales dinámicos
  con tema Azul Clínico por defecto, reloj notorio y verificación segura.
---

# Arquitectura del Proyecto — Sistema de Seguimiento Clínico (SSC)

## 1. Visión y principios

El **Sistema de Seguimiento Clínico (SSC)** es un sistema web clínico para el seguimiento rápido y estructurado de pacientes hospitalizados o en observación. Prioriza la claridad inmediata en turnos médicos: fecha y hora notorias en todo momento, flujo secuencial de pendientes por paciente, registro de información a familiares y notas clínicas con formato enriquecido.

### Módulos principales (Sidebar izquierdo)

El sistema se organiza en una navegación lateral fija de **4 módulos**:

1. **Lista de Pacientes (`/`)**:
   - Buscador dinámico en tiempo real por **DNI**, **Nombre** o **Apellido** (con soporte opcional por Nro. de cama).
   - Filtros rápidos por estado: **Todos**, **Pendiente**, **En proceso** y **Finalizado**, con contadores alineados (`tabular-nums`).
   - Selector de densidad de fila: **Solo estados** (predeterminado, mostrando badges compactos por estado) o **Detalle rápido** (estudios + fecha).
   - Tabla compacta de **1 fila horizontal por paciente** (**Paciente / DNI**, **Nro. de Cama**, **Estados** y botón **Ver**).
   - Al pulsar **Ver** (o la fila) se abre un **Modal centrado profesional (`PatientDetailModal`)** con el detalle completo del paciente y el **flujo secuencial horizontal de 3 etapas** por pendiente/estudio:
     - **Pendiente**: check con descripción del estudio o tarea (ej. *Tomografía*) y su **fecha** al lado.
     - **En proceso**: se habilita únicamente cuando se marca el check de *Pendiente*; al marcarlo habilita el paso a *Finalizado*.
     - **Finalizado**: estado completado al marcar *En proceso* (permitiendo retroceder o corregir si hubo un clic accidental, pero respetando el orden secuencial para avanzar).
2. **Información Familiar (`/informacion-familiar`)**:
   - Listado compacto de pacientes mostrando **Nombre del paciente** (+ DNI) y **Nro. de Cama**, con buscador rápido y filtros.
   - Dos controles tipo check explícitos y mutuamente excluyentes para evitar estados contradictorios:
     - **Se informó al familiar**
     - **No se informó al familiar**
   - Registro de fecha/hora de actualización y nota breve opcional de contacto.
3. **Interacciones y Reportes (`/interacciones-reportes`)**:
   - Editor de anotaciones médicas con formato de texto enriquecido básico (**Negrita**, *Cursiva*, Subrayado, listas con viñetas y numeradas) y **fecha** visible y registrada automáticamente.
   - Historial cronológico de reportes y notas del turno (asociables a un paciente o al turno general).
4. **Ajustes (`/ajustes`)**:
   - Selección de **Modo Claro** (Consultorio) y **Modo Oscuro** (*Modo Guardia / Midnight Obsidian*).
   - Selector de **6 paletas temáticas globales** (`Azul Clínico` por defecto) y color primario personalizado con restablecimiento.
   - Preferencia de densidad por defecto de la Lista de Pacientes (`Solo estados` vs `Detalle rápido`) y vista previa de tokens semánticos.

### Barra superior (`TopHeader`)

- Cabecera limpia que muestra de forma permanente el título del sistema (**Sistema de Seguimiento Clínico** / sigla **SSC** en móvil y sidebar), el subtítulo del módulo activo y la **fecha y hora actual de forma notoria** en vivo (`tabular-nums`), sin controles de tema que sobrecarguen la vista clínica.

### Principios de arquitectura

1. **Rutas en `src/app/`**: este repositorio utiliza App Router dentro de `src/` (`src/app/`) con alias de importación `@/*` apuntando a `./src/*` y React Compiler habilitado en `next.config.ts`.
2. **Páginas delgadas**: cada `src/app/**/page.tsx` actúa únicamente como orquestador de servidor (metadata y composición de alto nivel), sin marcado HTML directo ni hooks de cliente (ver `.agents/rules/architecture-nextjs.md`).
3. **Componentes agrupados por módulo en `src/components/`**: cada módulo (`pending-list`, `family-info`, `reports`) encapsula sus vistas y subcomponentes.
4. **Primitivas compartidas en `src/components/shared/`**: layout global (`AppShell`, `SidebarNav`, `TopHeader`, `LiveClock`, `ThemeQuickPicker`), providers y UI base reutilizable (`Button`, `Card`, `Badge`, `Input`, `Checkbox`, `Modal`, `EmptyState`).
5. **Separación de capas**:
   - `src/app/`: rutas, layouts, `globals.css` y metadata.
   - `src/components/`: UI y estados interactivos.
   - `src/lib/`: lógica pura sin JSX (fechas, máquina de estados del flujo, temas, persistencia segura, utilidades de clases).
   - `src/types/`: contratos TypeScript estrictos del dominio (sin `any`).
   - `src/hooks/`: hooks de cliente reutilizables (`useTheme`, `useClock`).
6. **Temas 100% guiados por tokens globales**: ningún componente define colores fijos; todo consume las variables CSS semánticas definidas en `src/app/globals.css` y reguladas por `.agents/rules/ui-tokens.md`.
7. **Simplicidad incremental**: crear únicamente los archivos y abstracciones necesarios para cada módulo sin sobre-ingeniería.

---

## 2. Esqueleto objetivo del proyecto

```text
RecordPacientes/
├── src/
│   ├── app/                                # Rutas y layouts (Next.js App Router)
│   │   ├── globals.css                     # Tokens semánticos, temas dinámicos y @theme inline (Tailwind v4)
│   │   ├── layout.tsx                      # Layout raíz, fuentes Geist, Providers y AppShell
│   │   ├── page.tsx                        # Módulo 1: Lista de Pacientes / Pendientes (/)
│   │   ├── informacion-familiar/
│   │   │   └── page.tsx                    # Módulo 2: Información Familiar
│   │   ├── interacciones-reportes/
│   │   │   └── page.tsx                    # Módulo 3: Interacciones y Reportes
│   │   └── ajustes/
│   │       └── page.tsx                    # Módulo 4: Ajustes (Temas, Modo Oscuro, Densidad)
│   │
│   ├── components/
│   │   ├── shared/                         # UI y estructura reutilizable globalmente
│   │   │   ├── layout/                     # AppShell, SidebarNav, TopHeader, LiveClock
│   │   │   ├── providers/                  # ThemeProvider, PendingStoreProvider
│   │   │   └── ui/                         # Button, Card, Badge, Input, Modal, EmptyState
│   │   ├── pending-list/                   # Módulo Lista de Pacientes / Pendientes
│   │   │   ├── PendingListView.tsx         # Coordinador de búsqueda, filtros, tabla y modales
│   │   │   ├── PendingFiltersBar.tsx       # Buscador dinámico + filtros + switch Solo estados/Detalle
│   │   │   ├── PatientPendingRow.tsx       # Fila compacta (1 línea): Paciente/DNI, Cama, Estados, Ver
│   │   │   ├── PatientDetailModal.tsx      # Modal centrado profesional con pendientes y 3 checks
│   │   │   ├── WorkflowStepChecks.tsx      # Flujo secuencial horizontal (Pendiente -> En proceso -> Finalizado)
│   │   │   └── AddPendingModal.tsx         # Modal para registrar paciente y/o nuevo pendiente con fecha
│   │   ├── family-info/                    # Módulo Información Familiar
│   │   │   ├── FamilyInfoView.tsx          # Buscador, filtros y tabla compacta
│   │   │   └── FamilyStatusRow.tsx         # Paciente, Nro. Cama y checks Se informó / No se informó
│   │   ├── reports/                        # Módulo Interacciones y Reportes
│   │   │   ├── ReportsView.tsx             # Vista de anotaciones médicas e historial
│   │   │   ├── RichTextNoteEditor.tsx      # Editor con negrita, cursiva, subrayado, listas y fecha
│   │   │   └── ReportHistoryList.tsx       # Lista cronológica de reportes guardados
│   │   └── settings/                       # Módulo Ajustes
│   │       └── SettingsView.tsx            # Modo Claro/Oscuro, 6 temas, color custom y densidad
│   │
│   ├── hooks/                              # Hooks de cliente reutilizables
│   │   ├── useTheme.ts                     # Lectura/cambio de tema (data-theme) y modo (data-mode)
│   │   └── useClock.ts                     # Reloj y fecha en vivo con hidratación SSR segura
│   │
│   ├── lib/                                # Lógica pura y utilidades (sin JSX)
│   │   ├── dates.ts                        # Formateo de fecha/hora notoria y fechas de estudios
│   │   ├── themes.ts                       # Definición de presets de temas (Azul Clínico por defecto + extras)
│   │   ├── workflow.ts                     # Reglas de transición secuencial del flujo de pendientes
│   │   ├── storage.ts                      # Persistencia segura en cliente (localStorage)
│   │   └── cn.ts                           # Helper para composición de clases condicionales
│   │
│   └── types/                              # Contratos TypeScript compartidos
│       ├── patient.ts                      # Patient (id, dni, firstName, lastName, bedNumber)
│       ├── pending.ts                      # PendingTask, PendingStatus ("pending" | "in_progress" | "completed")
│       ├── family.ts                       # FamilyContactRecord, FamilyNotifyStatus
│       ├── report.ts                       # ClinicalReport
│       └── theme.ts                        # ThemePresetId, ColorMode, ThemeConfig
```

---

## 3. Modelo de datos y máquina de estados

- **`Patient`**: `id`, `dni`, `firstName`, `lastName`, `bedNumber`. La búsqueda dinámica compara `dni`, `firstName`, `lastName`, nombre completo y opcionalmente `bedNumber` de forma insensible a mayúsculas y tildes.
- **`PendingTask`**: `id`, `patientId`, `title` (ej. *"Tomografía"*), `scheduledDate` (fecha mostrada junto al check), `status: "pending" | "in_progress" | "completed"`, y marcas de tiempo opcionales (`startedAt`, `completedAt`).
  - **Regla del flujo secuencial (`src/lib/workflow.ts`)**:
    1. Estado inicial sin avanzar: `Pendiente` disponible para marcar junto a su fecha. `En proceso` permanece deshabilitado hasta marcar `Pendiente`.
    2. Al marcar el check `Pendiente`: se habilita `En proceso` (y el ítem puede pasar a estado `in_progress` al activarlo).
    3. Al marcar el check `En proceso`: avanza a `Finalizado` (`completed`).
    4. Se permite desmarcar para corregir un clic accidental manteniendo la coherencia de la secuencia.
- **`FamilyContactRecord`**: `patientId`, `status: "informed" | "not_informed" | "unregistered"`, `updatedAt`, `note?`. Los checks *"Se informó al familiar"* y *"No se informó al familiar"* son mutuamente excluyentes.
- **`ClinicalReport`**: `id`, `patientId?`, `date`, `contentHtml` (contenido sanitizado generado por el editor con negrita, cursiva, subrayado y listas), `updatedAt`.

---

## 4. Responsabilidades de cada capa e hidratación SSR

### 4.1 `src/app/**/page.tsx`
- Mantener las páginas delgadas: definen `metadata` y renderizan la vista principal del módulo (`PendingListView`, `FamilyInfoView`, `ReportsView`).
- No incluir `<div>`, `<button>`, `<input>`, `useState` ni `useEffect` directamente en `page.tsx`.

### 4.2 Server Components vs Client Components
- Todos los componentes son **Server Components por defecto**.
- Usar `"use client"` únicamente en componentes que requieran estado, eventos, timers (`useClock`), `localStorage` o APIs del navegador (`document.execCommand` / Selection API en el editor, o manipulación de `document.documentElement`).
- **Hidratación segura (SSR)**:
  - `useClock` debe inicializar en estado neutro durante SSR y comenzar a actualizar fecha/hora al montar en cliente para evitar mismatch de hidratación.
  - La lectura inicial de `data-theme` y `data-mode` desde `localStorage` debe aplicarse de forma segura sin provocar discrepancias entre servidor y cliente.

### 4.3 Separación de estilos
- Usar Tailwind CSS v4 con las utilidades semánticas expuestas mediante `@theme inline` en `src/app/globals.css`.
- Cuando un componente crezca en clases utilitarias, extraer un archivo hermano `Componente.styles.ts`.
- Prohibido usar colores fijos o hexadecimales directos en componentes (ver `.agents/rules/ui-tokens.md`).

---

## 5. Responsive y accesibilidad

- **Escritorio (>= 1024px)**: sidebar izquierdo fijo con los 4 módulos, cabecera superior con título **Sistema de Seguimiento Clínico (SSC)** y reloj/fecha notorio.
- **Tablet (768px – 1023px)**: sidebar compacto o colapsable, tarjetas de pacientes con controles táctiles amplios (`min-h-11`).
- **Móvil (< 768px)**: barra de navegación inferior o menú accesible con los 3 módulos, cabecera adaptada manteniendo fecha/hora visible y filas de pacientes apiladas de lectura rápida.
- **Accesibilidad**: HTML semántico (`aside`, `header`, `nav`, `main`, `section`), navegación completa por teclado, foco visible con `focus-visible:ring-2 focus-visible:ring-primary`, etiquetas `aria-label` en botones de solo icono y estados claros de carga, vacío y error.

---

## 6. Verificación obligatoria antes de entregar cambios

Ejecutar siempre los comandos reales del proyecto:

```bash
pnpm lint
pnpm format:check
pnpm exec next typegen
pnpm exec tsc --noEmit
pnpm build
```

Además:
- Verificar visualmente en **Modo Claro** (predeterminado) y **Modo Oscuro** (*Modo Guardia*), y en al menos **dos temas de color** (incluyendo **Azul Clínico** por defecto).
- Confirmar que ningún componente introduzca colores fijos fuera de `src/app/globals.css` ni emojis en la interfaz.
- No dejar código muerto, imports sin uso ni archivos obsoletos.
