export type NavIconKey =
  | "hc-ingreso"
  | "pending"
  | "lab"
  | "imaging"
  | "family"
  | "reports"
  | "epicrisis"
  | "settings";

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: NavIconKey;
}

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/hc-ingreso",
    label: "HC de Ingreso",
    shortLabel: "HC Ingreso",
    description: "Historia clínica de ingreso, nota y Word",
    icon: "hc-ingreso",
  },
  {
    href: "/lista-pacientes",
    label: "Lista de Pacientes",
    shortLabel: "Pacientes",
    description: "Seguimiento de pendientes y camas",
    icon: "pending",
  },
  {
    href: "/informacion-familiar",
    label: "Información Familiar",
    shortLabel: "Familiar",
    description: "Registro de contacto a familiares",
    icon: "family",
  },
  {
    href: "/laboratorio",
    label: "Laboratorio",
    shortLabel: "Laboratorio",
    description: "Hemograma, hemoglobina y tendencias",
    icon: "lab",
  },
  {
    href: "/imagenes-estudios",
    label: "Imágenes y Estudios",
    shortLabel: "Imágenes",
    description: "Rayos X, tomografías, ecografías y PDFs",
    icon: "imaging",
  },
  {
    href: "/interacciones-reportes",
    label: "Interacciones y Reportes",
    shortLabel: "Reportes",
    description: "Notas médicas y evolución del turno",
    icon: "reports",
  },
  {
    href: "/epicrisis",
    label: "Epicrisis",
    shortLabel: "Epicrisis",
    description: "Historia clínica, epicrisis y exportación PDF",
    icon: "epicrisis",
  },
];

export const SETTINGS_NAV_ITEM: NavItem = {
  href: "/ajustes",
  label: "Ajustes",
  shortLabel: "Ajustes",
  description: "Tema visual, modo guardia y densidad",
  icon: "settings",
};

export const ALL_NAV_ITEMS: readonly NavItem[] = [
  ...PRIMARY_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
];

export function isNavHrefActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}
