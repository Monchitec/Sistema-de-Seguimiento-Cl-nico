"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings, ShieldCheck, User, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { isNavHrefActive, SETTINGS_NAV_ITEM } from "@/lib/navigation";

export function MobileBottomBar() {
  const pathname = usePathname();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const settingsActive = isNavHrefActive(pathname, SETTINGS_NAV_ITEM.href);

  useEffect(() => {
    if (!isUserMenuOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isUserMenuOpen]);

  return (
    <div ref={menuRef} className="md:hidden">
      {/* Popover compacto de perfil de usuario */}
      {isUserMenuOpen ? (
        <div
          role="dialog"
          aria-label="Perfil de usuario"
          className="border-border bg-surface animate-sheet-pop fixed right-3 bottom-18 z-40 w-64 rounded-2xl border p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="bg-primary-soft text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                <User className="h-5 w-5" strokeWidth={1.85} />
              </div>
              <div className="min-w-0">
                <div className="text-foreground truncate text-sm font-bold">
                  Personal Clínico
                </div>
                <div className="text-muted-foreground flex items-center gap-1 text-xs">
                  <ShieldCheck
                    className="text-status-done h-3.5 w-3.5 shrink-0"
                    strokeWidth={2}
                  />
                  <span>Turno activo · SSC</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsUserMenuOpen(false)}
              aria-label="Cerrar menú de usuario"
              className="text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer rounded-lg p-1"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ) : null}

      {/* Barra inferior fija en móvil: Ajustes + Usuario */}
      <nav
        aria-label="Accesos rápidos inferiores"
        className="border-border bg-surface/95 fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-1.5 border-t px-3 py-1.5 backdrop-blur-sm"
      >
        <Link
          href={SETTINGS_NAV_ITEM.href}
          onClick={() => setIsUserMenuOpen(false)}
          aria-current={settingsActive ? "page" : undefined}
          className={cn(
            "focus-visible:ring-primary flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none",
            settingsActive
              ? "bg-primary-soft text-primary font-bold"
              : "text-muted-foreground hover:bg-muted hover:text-foreground font-medium",
          )}
        >
          <Settings className="h-4 w-4 shrink-0" strokeWidth={1.85} />
          <span>Ajustes</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsUserMenuOpen((prev) => !prev)}
          aria-expanded={isUserMenuOpen}
          aria-haspopup="dialog"
          className={cn(
            "focus-visible:ring-primary flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none",
            isUserMenuOpen
              ? "bg-primary-soft text-primary font-bold"
              : "text-muted-foreground hover:bg-muted hover:text-foreground font-medium",
          )}
        >
          <User className="h-4 w-4 shrink-0" strokeWidth={1.85} />
          <span>Usuario</span>
        </button>
      </nav>
    </div>
  );
}
