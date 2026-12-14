"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ClipboardCheck,
  ClipboardList,
  ClipboardPlus,
  FileImage,
  FileText,
  FlaskConical,
  ScrollText,
  Settings,
  Users,
} from "lucide-react";
import { LiveClock } from "@/components/shared/layout/LiveClock";
import { cn } from "@/lib/cn";
import {
  isNavHrefActive,
  PRIMARY_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
  type NavIconKey,
} from "@/lib/navigation";

const SIDEBAR_STORAGE_KEY = "ssc:sidebar-collapsed:v1";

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

function renderNavIcon(icon: NavIconKey, sizeClass = "h-4 w-4") {
  switch (icon) {
    case "hc-ingreso":
      return (
        <ClipboardPlus
          className={cn(sizeClass, "shrink-0")}
          strokeWidth={1.75}
        />
      );
    case "pending":
      return <Users className={cn(sizeClass, "shrink-0")} strokeWidth={1.75} />;
    case "lab":
      return (
        <FlaskConical
          className={cn(sizeClass, "shrink-0")}
          strokeWidth={1.75}
        />
      );
    case "imaging":
      return (
        <FileImage className={cn(sizeClass, "shrink-0")} strokeWidth={1.75} />
      );
    case "epicrisis":
      return (
        <ScrollText className={cn(sizeClass, "shrink-0")} strokeWidth={1.75} />
      );
    case "formatos":
      return (
        <FileText className={cn(sizeClass, "shrink-0")} strokeWidth={1.75} />
      );
    case "rps":
      return (
        <ClipboardList
          className={cn(sizeClass, "shrink-0")}
          strokeWidth={1.75}
        />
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

  const settingsActive = isNavHrefActive(pathname, SETTINGS_NAV_ITEM.href);

  return (
    <aside
      className={cn(
        "border-border bg-surface sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r transition-[width] duration-200 md:flex",
        isCollapsed ? "md:w-20" : "md:w-64 lg:w-68",
      )}
    >
      {/* Botón flotante estilo CRM sobre el borde derecho del sidebar */}
      <button
        type="button"
        onClick={toggleCollapsedStore}
        aria-expanded={!isCollapsed}
        title={isCollapsed ? "Expandir menú lateral" : "Minimizar menú lateral"}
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
          "border-border flex h-[73px] shrink-0 items-center border-b",
          isCollapsed ? "justify-center px-2" : "gap-2 pr-5 pl-3.5",
        )}
      >
        <div className="bg-primary text-primary-foreground flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm">
          <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
        </div>
        {!isCollapsed ? <LiveClock variant="sidebar" /> : null}
      </div>

      <nav
        aria-label="Módulos principales"
        className={cn(
          "flex flex-1 flex-col gap-1.5 overflow-y-auto",
          isCollapsed ? "items-center p-2.5" : "p-3.5",
        )}
      >
        {!isCollapsed ? (
          <div className="text-muted-foreground px-3 pb-1 text-xs font-semibold tracking-wider uppercase">
            Módulos
          </div>
        ) : null}

        {PRIMARY_NAV_ITEMS.map((item) => {
          const current = isNavHrefActive(pathname, item.href);
          const showSeparatorBefore = item.icon === "formatos";

          if (isCollapsed) {
            return (
              <div key={item.href} className="flex flex-col items-center">
                {showSeparatorBefore ? (
                  <div className="border-border my-1.5 w-8 border-t" />
                ) : null}
                <Link
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
                    "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                    current
                    ? "border-primary-border bg-primary-soft text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground border-transparent",
                )}
              >
                {renderNavIcon(item.icon, "h-5 w-5")}
              </Link>
              </div>
            );
          }

          return (
            <div key={item.href}>
              {showSeparatorBefore ? (
                <div className="border-border my-2 border-t" />
              ) : null}
              <Link
                href={item.href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
                current
                  ? "border-primary-border bg-primary-soft text-primary font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground border-transparent font-medium",
              )}
            >
              {renderNavIcon(item.icon)}
              <span className="truncate">{item.label}</span>
            </Link>
            </div>
          );
        })}
      </nav>

      {/* Ajustes fijo en la parte inferior del sidebar (acompaña el scroll) */}
      <div
        className={cn(
          "border-border mt-auto shrink-0 border-t",
          isCollapsed ? "flex justify-center p-2.5" : "p-3.5",
        )}
      >
        {isCollapsed ? (
          <Link
            href={SETTINGS_NAV_ITEM.href}
            title={SETTINGS_NAV_ITEM.label}
            aria-label={SETTINGS_NAV_ITEM.label}
            aria-current={settingsActive ? "page" : undefined}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-xl border transition-colors",
              "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
              settingsActive
                ? "border-primary-border bg-primary-soft text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground border-transparent",
            )}
          >
            {renderNavIcon(SETTINGS_NAV_ITEM.icon, "h-5 w-5")}
          </Link>
        ) : (
          <Link
            href={SETTINGS_NAV_ITEM.href}
            aria-current={settingsActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
              "focus-visible:ring-primary focus-visible:ring-2 focus-visible:outline-none",
              settingsActive
                ? "border-primary-border bg-primary-soft text-primary font-semibold"
                : "text-muted-foreground hover:bg-muted hover:text-foreground border-transparent font-medium",
            )}
          >
            {renderNavIcon(SETTINGS_NAV_ITEM.icon)}
            <span className="truncate">{SETTINGS_NAV_ITEM.label}</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
