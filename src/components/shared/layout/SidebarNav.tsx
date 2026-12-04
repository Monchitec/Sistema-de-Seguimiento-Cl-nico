"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardCheck,
  ClipboardList,
  FileText,
  Settings,
  Users,
} from "lucide-react";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { cn } from "@/lib/cn";
import { countPendingStatuses } from "@/lib/workflow";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: "pending" | "family" | "reports" | "settings";
}

const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    label: "Lista de Pacientes",
    shortLabel: "Pacientes",
    icon: "pending",
  },
  {
    href: "/informacion-familiar",
    label: "Información Familiar",
    shortLabel: "Familiar",
    icon: "family",
  },
  {
    href: "/interacciones-reportes",
    label: "Interacciones y Reportes",
    shortLabel: "Reportes",
    icon: "reports",
  },
];

const SETTINGS_ITEM: NavItem = {
  href: "/ajustes",
  label: "Ajustes",
  shortLabel: "Ajustes",
  icon: "settings",
};

function renderNavIcon(icon: NavItem["icon"]) {
  switch (icon) {
    case "pending":
      return <ClipboardCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />;
    case "family":
      return <Users className="h-4 w-4 shrink-0" strokeWidth={1.75} />;
    case "reports":
      return <FileText className="h-4 w-4 shrink-0" strokeWidth={1.75} />;
    case "settings":
      return <Settings className="h-4 w-4 shrink-0" strokeWidth={1.75} />;
  }
}

export function SidebarNav() {
  const pathname = usePathname();
  const { patients, tasks, familyRecords, reports } = usePendingStore();

  const counts = countPendingStatuses(tasks);
  const activePendingsCount = counts.pending + counts.in_progress;
  const notInformedCount = patients.filter(
    (patient) => familyRecords[patient.id]?.status === "not_informed",
  ).length;

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  function renderBadge(icon: NavItem["icon"]) {
    if (icon === "pending") {
      return (
        <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-bold tabular-nums">
          {activePendingsCount}
        </span>
      );
    }
    if (icon === "family") {
      return (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
            notInformedCount > 0
              ? "bg-status-alert-soft text-status-alert"
              : "bg-muted text-muted-foreground",
          )}
        >
          {notInformedCount}
        </span>
      );
    }
    if (icon === "reports") {
      return (
        <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-bold tabular-nums">
          {reports.length}
        </span>
      );
    }
    return null;
  }

  return (
    <>
      {/* Sidebar lateral izquierdo en escritorio y tablet */}
      <aside className="border-border bg-surface hidden shrink-0 flex-col border-r transition-colors md:flex md:w-64 lg:w-68">
        <div className="border-border flex items-center gap-3 border-b px-5 py-4">
          <div className="bg-primary text-primary-foreground flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm">
            <ClipboardList className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="text-foreground truncate text-sm font-bold tracking-tight">
              SSC
            </div>
            <div className="text-muted-foreground truncate text-xs">
              Sistema de Seguimiento Clínico
            </div>
          </div>
        </div>

        <nav
          aria-label="Módulos principales"
          className="flex flex-1 flex-col gap-1.5 p-3.5"
        >
          <div className="text-muted-foreground px-3 pb-1 text-xs font-semibold tracking-wider uppercase">
            Módulos
          </div>

          {PRIMARY_NAV_ITEMS.map((item) => {
            const current = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                  "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                  current
                    ? "border-primary-border bg-primary-soft text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground border-transparent font-medium",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {renderNavIcon(item.icon)}
                  <span className="truncate">{item.label}</span>
                </span>
                {renderBadge(item.icon)}
              </Link>
            );
          })}

          <div className="border-border my-2 border-t" />

          <Link
            href={SETTINGS_ITEM.href}
            aria-current={isActive(SETTINGS_ITEM.href) ? "page" : undefined}
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
              "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
              isActive(SETTINGS_ITEM.href)
                ? "border-primary-border bg-primary-soft text-primary font-semibold"
                : "text-muted-foreground hover:bg-muted hover:text-foreground border-transparent font-medium",
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {renderNavIcon(SETTINGS_ITEM.icon)}
              <span className="truncate">{SETTINGS_ITEM.label}</span>
            </span>
          </Link>
        </nav>

        <div className="border-border bg-muted m-3.5 space-y-2 rounded-2xl border p-4">
          <div className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            Resumen del Turno
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Pendientes</span>
            <span className="text-status-pending font-bold tabular-nums">
              {counts.pending}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">En proceso</span>
            <span className="text-status-progress font-bold tabular-nums">
              {counts.in_progress}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Finalizados</span>
            <span className="text-status-done font-bold tabular-nums">
              {counts.completed}
            </span>
          </div>
        </div>
      </aside>

      {/* Navegación inferior en móvil */}
      <nav
        aria-label="Navegación móvil"
        className="border-border bg-surface fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1 border-t p-1.5 md:hidden"
      >
        {[...PRIMARY_NAV_ITEMS, SETTINGS_ITEM].map((item) => {
          const current = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-xs transition-colors",
                current
                  ? "bg-primary-soft text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground font-medium",
              )}
            >
              {renderNavIcon(item.icon)}
              <span className="truncate">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
