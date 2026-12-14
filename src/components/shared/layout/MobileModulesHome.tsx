"use client";

import Link from "next/link";
import {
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
import { PRIMARY_NAV_ITEMS, type NavIconKey } from "@/lib/navigation";

function renderModuleIcon(icon: NavIconKey) {
  switch (icon) {
    case "hc-ingreso":
      return <ClipboardPlus className="h-6 w-6" strokeWidth={1.75} />;
    case "pending":
      return <Users className="h-6 w-6" strokeWidth={1.75} />;
    case "lab":
      return <FlaskConical className="h-6 w-6" strokeWidth={1.75} />;
    case "imaging":
      return <FileImage className="h-6 w-6" strokeWidth={1.75} />;
    case "epicrisis":
      return <ScrollText className="h-6 w-6" strokeWidth={1.75} />;
    case "formatos":
      return <FileText className="h-6 w-6" strokeWidth={1.75} />;
    case "rps":
      return <ClipboardList className="h-6 w-6" strokeWidth={1.75} />;
    case "settings":
      return <Settings className="h-6 w-6" strokeWidth={1.75} />;
  }
}

export function MobileModulesHome() {
  function getMobileHref(href: string): string {
    if (href === "/") return "/?vista=pacientes";
    return href;
  }

  return (
    <section
      aria-label="Inicio de módulos clínicos"
      className="mx-auto max-w-md space-y-5 pt-2"
    >
      <div className="animate-fade-up text-center">
        <h1 className="text-foreground text-xl font-bold tracking-tight">
          Sistema de Seguimiento Clínico
        </h1>
      </div>

      {/* Cuadrícula de tarjetas de módulos estilo portal clínico */}
      <div className="grid grid-cols-2 gap-3">
        {PRIMARY_NAV_ITEMS.map((item, index) => (
          <Link
            key={item.href}
            href={getMobileHref(item.href)}
            style={{ animationDelay: `${index * 50}ms` }}
            className="animate-fade-up border-border bg-card hover:border-primary-border hover:bg-card-hover focus-visible:ring-primary group flex min-h-[126px] flex-col items-center justify-center gap-2.5 rounded-2xl border p-4 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none active:scale-[0.97]"
          >
            <div className="bg-primary-soft text-primary flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105">
              {renderModuleIcon(item.icon)}
            </div>

            <span className="text-foreground line-clamp-2 text-xs leading-tight font-semibold">
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
