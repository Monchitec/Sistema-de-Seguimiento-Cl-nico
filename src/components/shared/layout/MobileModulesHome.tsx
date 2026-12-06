"use client";

import Link from "next/link";
import {
  ClipboardCheck,
  FileImage,
  FileText,
  FlaskConical,
  Settings,
  Users,
} from "lucide-react";
import { usePendingStore } from "@/components/shared/providers/PendingStoreProvider";
import { cn } from "@/lib/cn";
import { getPatientLabAlertStats } from "@/lib/labAnalytics";
import { PRIMARY_NAV_ITEMS, type NavIconKey } from "@/lib/navigation";
import { countPendingStatuses } from "@/lib/workflow";

function renderModuleIcon(icon: NavIconKey) {
  switch (icon) {
    case "pending":
      return <ClipboardCheck className="h-6 w-6" strokeWidth={1.75} />;
    case "lab":
      return <FlaskConical className="h-6 w-6" strokeWidth={1.75} />;
    case "imaging":
      return <FileImage className="h-6 w-6" strokeWidth={1.75} />;
    case "family":
      return <Users className="h-6 w-6" strokeWidth={1.75} />;
    case "reports":
      return <FileText className="h-6 w-6" strokeWidth={1.75} />;
    case "settings":
      return <Settings className="h-6 w-6" strokeWidth={1.75} />;
  }
}

export function MobileModulesHome() {
  const { patients, tasks, familyRecords, reports, labRecords } =
    usePendingStore();

  const counts = countPendingStatuses(tasks);
  const activePendingsCount = counts.pending + counts.in_progress;
  const notInformedCount = patients.filter(
    (patient) => familyRecords[patient.id]?.status === "not_informed",
  ).length;
  const patientsWithLabAlerts = patients.filter(
    (patient) =>
      getPatientLabAlertStats(labRecords, patient.id).abnormalCount > 0,
  ).length;
  const totalImagingCount =
    patients.reduce((acc, p) => acc + (p.attachments?.length ?? 0), 0) +
    tasks.reduce((acc, t) => acc + (t.attachments?.length ?? 0), 0);

  function getMobileHref(href: string): string {
    if (href === "/") return "/?vista=pacientes";
    return href;
  }

  function getCardBadge(icon: NavIconKey): {
    count: number;
    tone: "primary" | "alert" | "neutral";
    label: string;
  } | null {
    if (icon === "pending" && activePendingsCount > 0) {
      return {
        count: activePendingsCount,
        tone: "primary",
        label: "pendientes activos",
      };
    }
    if (icon === "lab") {
      if (patientsWithLabAlerts > 0) {
        return {
          count: patientsWithLabAlerts,
          tone: "alert",
          label: "con valores alterados",
        };
      }
      if (labRecords.length > 0) {
        return {
          count: labRecords.length,
          tone: "neutral",
          label: "controles registrados",
        };
      }
      return null;
    }
    if (icon === "imaging" && totalImagingCount > 0) {
      return {
        count: totalImagingCount,
        tone: "neutral",
        label: "imágenes o PDFs",
      };
    }
    if (icon === "family" && notInformedCount > 0) {
      return {
        count: notInformedCount,
        tone: "alert",
        label: "sin informar",
      };
    }
    if (icon === "reports" && reports.length > 0) {
      return {
        count: reports.length,
        tone: "neutral",
        label: "reportes",
      };
    }
    return null;
  }

  return (
    <section
      aria-label="Inicio de módulos clínicos"
      className="mx-auto max-w-md space-y-5 pt-2"
    >
      <div className="animate-fade-up space-y-1 text-center">
        <h1 className="text-foreground text-xl font-bold tracking-tight">
          Sistema de Seguimiento Clínico
        </h1>
        <p className="text-muted-foreground text-xs">
          Selecciona un módulo para comenzar tu turno
        </p>
      </div>

      {/* Cuadrícula de tarjetas de módulos estilo portal clínico */}
      <div className="grid grid-cols-2 gap-3">
        {PRIMARY_NAV_ITEMS.map((item, index) => {
          const badge = getCardBadge(item.icon);

          return (
            <Link
              key={item.href}
              href={getMobileHref(item.href)}
              style={{ animationDelay: `${index * 50}ms` }}
              className="animate-fade-up border-border bg-card hover:border-primary-border hover:bg-card-hover focus-visible:ring-primary group relative flex min-h-[126px] flex-col items-center justify-center gap-2.5 rounded-2xl border p-4 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none active:scale-[0.97]"
            >
              {badge ? (
                <span
                  title={`${badge.count} ${badge.label}`}
                  className={cn(
                    "absolute top-2.5 right-2.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-bold tabular-nums",
                    badge.tone === "alert"
                      ? "bg-status-alert text-status-alert-foreground"
                      : badge.tone === "primary"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground border-border border",
                  )}
                >
                  {badge.count}
                </span>
              ) : null}

              <div className="bg-primary-soft text-primary flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105">
                {renderModuleIcon(item.icon)}
              </div>

              <span className="text-foreground line-clamp-2 text-xs leading-tight font-semibold">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Resumen del turno */}
      <div
        style={{ animationDelay: "260ms" }}
        className="animate-fade-up border-border bg-card space-y-2.5 rounded-2xl border p-4 shadow-xs"
      >
        <div className="text-muted-foreground text-center text-[11px] font-semibold tracking-wider uppercase">
          Resumen del Turno · {patients.length} pacientes
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <div className="text-status-pending text-base font-bold tabular-nums">
              {counts.pending}
            </div>
            <div className="text-muted-foreground text-[11px] font-medium">
              Pendientes
            </div>
          </div>
          <div className="border-border border-l">
            <div className="text-status-progress text-base font-bold tabular-nums">
              {counts.in_progress}
            </div>
            <div className="text-muted-foreground text-[11px] font-medium">
              En proceso
            </div>
          </div>
          <div className="border-border border-l">
            <div className="text-status-done text-base font-bold tabular-nums">
              {counts.completed}
            </div>
            <div className="text-muted-foreground text-[11px] font-medium">
              Finalizados
            </div>
          </div>
          <div className="border-border border-l">
            <div
              className={cn(
                "text-base font-bold tabular-nums",
                patientsWithLabAlerts > 0
                  ? "text-status-alert"
                  : "text-status-done",
              )}
            >
              {patientsWithLabAlerts}
            </div>
            <div className="text-muted-foreground text-[11px] font-medium">
              Alertas Lab
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
