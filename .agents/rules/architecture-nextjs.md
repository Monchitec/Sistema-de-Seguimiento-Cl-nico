# Estándar Profesional de Arquitectura (Next.js App Router)

## 1. Principio de Responsabilidad Única para Rutas (`src/app/**/page.tsx`)

- Los archivos `page.tsx` del proyecto **Sistema de Seguimiento Clínico (SSC)** son **únicamente orquestadores del servidor**, no pantallas de diseño.
- **Rutas principales esperadas**:
  - `src/app/page.tsx` → Módulo **Lista de Pacientes / Pendientes** (`/`).
  - `src/app/informacion-familiar/page.tsx` → Módulo **Información Familiar** (`/informacion-familiar`).
  - `src/app/interacciones-reportes/page.tsx` → Módulo **Interacciones y Reportes** (`/interacciones-reportes`).
  - `src/app/ajustes/page.tsx` → Módulo **Ajustes** (`/ajustes`).
- **Estructura permitida en `page.tsx`:**
  1. Metadata SEO (`Metadata` o `generateMetadata`).
  2. Preparación de datos del servidor (parámetros de ruta, cookies, headers, llamadas asíncronas).
  3. Composición de alto nivel (`return <PendingListView />` o envuelto con `<Suspense>`).
- **PROHIBICIÓN ESTRICTA:**
  - `page.tsx` NO debe contener marcado HTML directo (prohibido escribir etiquetas como `<div>`, `<button>`, `<header>`, `<main>`, `<p>`, `<input>`, listas, etc. directamente en la página).
  - `page.tsx` NO debe contener hooks de estado ni APIs de cliente (`useState`, `useEffect`, `useRef`, `window`, eventos `onClick`, etc.).
  - Si la página supera las ~100-120 líneas, la lógica de obtención o transformación de datos debe extraerse a `src/lib/` o archivos de consultas/acciones dedicados.

## 2. Organización en `src/components/`

- **Componentes de Módulo (`src/components/<modulo>/`):**
  - Toda la interfaz visual, layout, estilos y eventos de usuario deben vivir organizados por módulo funcional:
    - `src/components/pending-list/` (buscador dinámico, filtros, tabla compacta por paciente, modal centrado de detalle y flujo secuencial de 3 checks).
    - `src/components/family-info/` (estado de información al familiar por paciente y cama).
    - `src/components/reports/` (editor de notas con formato básico y fecha, historial de reportes).
    - `src/components/settings/` (modo claro/oscuro, 6 paletas temáticas globales, color personalizado y densidad de tabla).
  - **No requieren ser reutilizables.** Su existencia se justifica por modularidad, legibilidad y separación de responsabilidades.
  - Divide pantallas complejas en subcomponentes pequeños y enfocados dentro de esa misma carpeta.
- **Componentes Compartidos (`src/components/shared/`):**
  - Reservados para estructura transversal (`AppShell`, `SidebarNav`, `TopHeader`, `LiveClock`, `ThemeQuickPicker`, providers) y primitivas UI reutilizables en todo el proyecto (`Button`, `Card`, `Badge`, `Input`, `Checkbox`, `Modal`, `EmptyState`).

## 3. Tolerancia Cero al Código Monolítico

- Si una tarea requiere modificar una página y encuentras un `page.tsx` que mezcle interfaz visual y lógica de cliente, **está estrictamente prohibido seguir agregando código en él**. Se debe refactorizar delegando hacia `src/components/<modulo>/` antes o durante la tarea.

## 4. Convenciones del Proyecto y Next.js 16

- Consultar `AGENTS.md` (Next.js 16 + React Compiler) y `.agents/skills/app-architecture-Generico/SKILL.md` antes de crear o modificar rutas, layouts o componentes.
- Usar el alias `@/*` (resuelve a `./src/*`) y mantener la lógica pura en `src/lib/`, los contratos en `src/types/` y los hooks reutilizables en `src/hooks/`.
