"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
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

const SIDEBAR_STORAGE_KEY = "ssc:sidebar-collapsed:v1";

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

let cachedCollapsed: boolean | null = null;
const collapseListeners = new Set<() => void>();

function getClientCollapsed(): boolean {
  if (cachedCollapsed === null) {
    try {
      cachedCollapsed =
        window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
    } catch {
      cachedCollapsed = false;
    }
  }
  return cachedCollapsed;
}

function getServerCollapsed(): boolean {
  return false;
}

function subscribeCollapse(listener: () => void): () => void {
  collapseListeners.add(listener);
  return () => {
    collapseListeners.delete(listener);
  };
}

function toggleCollapsedStore(): void {
  const next = !getClientCollapsed();
  cachedCollapsed = next;
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
  } catch {
    // Ignorar errores de almacenamiento
  }
  collapseListeners.forEach((listener) => listener());
}

function renderNavIcon(icon: NavItem["icon"], sizeClass = "h-4 w-4") {
  switch (icon) {
    case "pending":
      return (
        <ClipboardCheck
          className={cn(sizeClass, "shrink-0")}
          strokeWidth={1.75}
        />
      );
    case "family":
      return <Users className={cn(sizeClass, "shrink-0")} strokeWidth={1.75} />;
    case "reports":
      return (
        <FileText className={cn(sizeClass, "shrink-0")} strokeWidth={1.75} />
      );
    case "settings":
      return (
        <Settings className={cn(sizeClass, "shrink-0")} strokeWidth={1.75} />
      );
  }
}

export function SidebarNav() {
  const pathname = usePathname();
  const isCollapsed = useSyncExternalStore(
    subscribeCollapse,
    getClientCollapsed,
    getServerCollapsed,
  );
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

  function getBadgeCount(icon: NavItem["icon"]): number | null {
    if (icon === "pending") return activePendingsCount;
    if (icon === "family") return notInformedCount;
    if (icon === "reports") return reports.length;
    return null;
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
      <aside
        className={cn(
          "border-border bg-surface relative hidden shrink-0 flex-col border-r transition-[width] duration-200 md:flex",
          isCollapsed ? "md:w-20" : "md:w-64 lg:w-68",
        )}
      >
        {/* Botón flotante estilo CRM sobre el borde derecho del sidebar */}
        <button
          type="button"
          onClick={toggleCollapsedStore}
          aria-expanded={!isCollapsed}
          title={
            isCollapsed ? "Expandir menú lateral" : "Minimizar menú lateral"
          }
          aria-label={
            isCollapsed ? "Expandir menú lateral" : "Minimizar menú lateral"
          }
          className="border-border bg-card text-muted-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-primary absolute top-6 -right-3.5 z-30 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border shadow-md transition-all duration-200 hover:scale-105 focus-visible:ring-2 focus-visible:outline-none"
        >
          <ChevronLeft
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              isCollapsed && "rotate-180",
            )}
            strokeWidth={2.25}
          />
        </button>

        <div
          className={cn(
            "border-border flex h-[73px] items-center border-b",
            isCollapsed ? "justify-center px-2" : "gap-3 px-5",
          )}
        >
          <div className="bg-primary text-primary-foreground flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm">
            <ClipboardList className="h-5 w-5" strokeWidth={1.75} />
          </div>
          {!isCollapsed ? (
            <div className="min-w-0">
              <div className="text-foreground truncate text-sm font-bold tracking-tight">
                SSC
              </div>
              <div className="text-muted-foreground truncate text-xs">
                Sistema de Seguimiento Clínico
              </div>
            </div>
          ) : null}
        </div>

        <nav
          aria-label="Módulos principales"
          className={cn(
            "flex flex-1 flex-col gap-1.5",
            isCollapsed ? "items-center p-2.5" : "p-3.5",
          )}
        >
          {!isCollapsed ? (
            <div className="text-muted-foreground px-3 pb-1 text-xs font-semibold tracking-wider uppercase">
              Módulos
            </div>
          ) : null}

          {PRIMARY_NAV_ITEMS.map((item) => {
            const current = isActive(item.href);
            const count = getBadgeCount(item.icon);

            if (isCollapsed) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={`${item.label}${count !== null ? ` (${count})` : ""}`}
                  aria-label={item.label}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "relative flex h-11 w-11 items-center justify-center rounded-xl border transition-colors",
                    "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                    current
                      ? "border-primary-border bg-primary-soft text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground border-transparent",
                  )}
                >
                  {renderNavIcon(item.icon, "h-5 w-5")}
                  {count !== null && count > 0 ? (
                    <span
                      className={cn(
                        "absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none font-bold tabular-nums",
                        item.icon === "family"
                          ? "bg-status-alert text-status-alert-foreground"
                          : "bg-primary text-primary-foreground",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                </Link>
              );
            }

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

          <div
            className={cn("border-border my-2 border-t", isCollapsed && "w-8")}
          />

          {isCollapsed ? (
            <Link
              href={SETTINGS_ITEM.href}
              title={SETTINGS_ITEM.label}
              aria-label={SETTINGS_ITEM.label}
              aria-current={isActive(SETTINGS_ITEM.href) ? "page" : undefined}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-xl border transition-colors",
                "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                isActive(SETTINGS_ITEM.href)
                  ? "border-primary-border bg-primary-soft text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground border-transparent",
              )}
            >
              {renderNavIcon(SETTINGS_ITEM.icon, "h-5 w-5")}
            </Link>
          ) : (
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
          )}
        </nav>

        {!isCollapsed ? (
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
        ) : null}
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
