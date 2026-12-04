# Regla Obligatoria de Sistema de Diseño y Tokens UI (Sistema de Seguimiento Clínico — SSC)

## 1. Prohibición estricta de colores arbitrarios y emojis
- Está **estrictamente prohibido** usar clases con colores fijos o arbitrarios de Tailwind como `bg-blue-*`, `bg-slate-*`, `bg-red-*`, `bg-green-*`, `bg-amber-*`, `bg-pink-*`, `text-gray-*`, `text-white`, `text-black` o códigos hexadecimales directos (`bg-[#...]`) dentro de componentes.
- Está **estrictamente prohibido** usar emojis en cualquier parte de la interfaz. Toda la iconografía debe provenir de `lucide-react`.
- **Motivo**: el **Sistema de Seguimiento Clínico (SSC)** mantiene **Azul Clínico (`#2563EB`)** como tema por defecto, pero permite cambiar entre **Modo Claro / Modo Oscuro** (*Modo Guardia*) y **múltiples paletas temáticas** (`data-theme`) en tiempo real. Cualquier color quemado rompe la personalización y el contraste.

## 2. Uso obligatorio de Tokens Semánticos (`src/app/globals.css`)
Todo componente nuevo o modificado debe consumir exclusivamente los tokens globales definidos en `src/app/globals.css` (expuestos mediante `@theme inline` de Tailwind CSS v4):

- **Superficies y texto**:
  - Fondo general: `bg-background`
  - Sidebar y cabecera (`TopHeader`): `bg-surface`
  - Tarjetas, filas de pacientes, editor y modales: `bg-card` y `hover:bg-card-hover`
  - Fondos secundarios / Inputs / Chips neutros: `bg-muted`
  - Texto principal: `text-foreground`
  - Texto secundario / Metadatos (DNI, etiquetas, fechas): `text-muted-foreground`
  - Bordes y divisores: `border-border`
  - Fondo de backdrop para modales: `bg-overlay`
  - Anillo de foco accesible: `ring-ring` / `ring-primary`
- **Acentos temáticos (Azul Clínico por defecto; cambian desde Ajustes según `data-theme` y `data-mode`)**:
  - Acción principal y navegación activa: `bg-primary`, `hover:bg-primary-hover`, `text-primary-foreground`, `bg-primary-soft`, `border-primary-border`, `ring-primary`
  - Acciones y chips secundarios: `bg-secondary`, `text-secondary-foreground`
  - Acento informativo complementario: `bg-accent`, `text-accent`
- **Estados semánticos del flujo clínico (significado invariable entre temáticas)**:
  - **Pendiente** (ej. estudio por iniciar): `bg-status-pending`, `text-status-pending`, `bg-status-pending-soft`, `border-status-pending-border`, `text-status-pending-foreground`
  - **En proceso** (estudio o gestión en curso): `bg-status-progress`, `text-status-progress`, `bg-status-progress-soft`, `border-status-progress-border`, `text-status-progress-foreground`
  - **Finalizado / Se informó al familiar**: `bg-status-done`, `text-status-done`, `bg-status-done-soft`, `border-status-done-border`, `text-status-done-foreground`
  - **No se informó al familiar / Alerta crítica**: `bg-status-alert`, `text-status-alert`, `bg-status-alert-soft`, `border-status-alert-border`, `text-status-alert-foreground`

## 3. Tipografía numérica, reloj notorio y accesibilidad
- Aplicar siempre `tabular-nums` en el **reloj y fecha notoria de la cabecera**, `DNI`, `Nro. de Cama`, fechas de pendientes y contadores de filtros.
- Ningún estado del flujo ni alerta familiar puede depender solo del color: incluir siempre etiqueta textual o ícono de `lucide-react`.
- Mantener áreas táctiles cómodas (`min-h-11` en acciones principales), `cursor-pointer` en controles habilitados, contraste mínimo WCAG AA (4.5:1) y foco visible con `focus-visible:ring-2 focus-visible:ring-primary`.

## 4. Respeto a los Skills del proyecto
- Antes de construir o modificar vistas, componentes o estilos, consultar siempre:
  - `.agents/skills/diseño-ui/SKILL.md`
  - `.agents/skills/app-architecture-Generico/SKILL.md`
