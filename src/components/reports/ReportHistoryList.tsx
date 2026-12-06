"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  FileText,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import { sanitizeReportHtml } from "@/lib/sanitizeHtml";
import type { ClinicalReport } from "@/types/report";

export interface ReportHistoryListProps {
  hasSelectedScope: boolean;
  reports: ClinicalReport[];
  onEdit: (report: ClinicalReport) => void;
  onDelete: (reportId: string) => void;
}

function extractPreviewText(html: string): string {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text || "Sin contenido";
}

export function ReportHistoryList({
  hasSelectedScope,
  reports,
  onEdit,
  onDelete,
}: ReportHistoryListProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Agrupar y ordenar por fecha (más reciente primero)
  const groupedByDate = useMemo(() => {
    const sorted = [...reports].sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt.localeCompare(a.createdAt);
    });

    const groups = new Map<string, ClinicalReport[]>();
    for (const report of sorted) {
      const list = groups.get(report.date) ?? [];
      list.push(report);
      groups.set(report.date, list);
    }

    return Array.from(groups.entries()).map(([date, items]) => ({
      date,
      label: formatDateDMY(date),
      items,
    }));
  }, [reports]);

  if (!hasSelectedScope) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={<Search className="h-6 w-6" strokeWidth={1.75} />}
          title="Busca un paciente para ver sus reportes"
          description="Selecciona un paciente (o Nota general del turno) en el buscador superior para ver su historial ordenado por fecha."
        />
      </Card>
    );
  }

  if (reports.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<FileText className="h-6 w-6" strokeWidth={1.75} />}
          title="Sin reportes guardados para este paciente"
          description="Usa el editor superior para registrar la primera anotación clínica."
        />
      </Card>
    );
  }

  function toggleItem(reportId: string) {
    setExpandedIds((prev) => ({
      ...prev,
      [reportId]: !prev[reportId],
    }));
  }

  return (
    <Card className="divide-border divide-y overflow-hidden">
      {groupedByDate.map((group) => (
        <div key={group.date}>
          {/* Encabezado de fecha clasificadora */}
          <div className="border-border bg-muted/60 flex items-center justify-between gap-2 border-b px-3.5 py-2">
            <div className="flex items-center gap-2">
              <CalendarDays
                className="text-primary h-3.5 w-3.5 shrink-0"
                strokeWidth={2}
              />
              <span className="text-foreground text-xs font-bold tabular-nums">
                {group.label}
              </span>
            </div>
            <Badge variant="neutral" className="text-[11px] tabular-nums">
              {group.items.length}{" "}
              {group.items.length === 1 ? "reporte" : "reportes"}
            </Badge>
          </div>

          <div className="divide-border divide-y">
            {group.items.map((report) => {
              const isOpen = Boolean(expandedIds[report.id]);
              const preview = extractPreviewText(report.contentHtml);

              return (
                <div key={report.id}>
                  <div className="hover:bg-card-hover flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleItem(report.id)}
                      className="focus-visible:ring-primary flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg text-left focus-visible:ring-2 focus-visible:outline-none"
                    >
                      <ChevronRight
                        className={cn(
                          "text-muted-foreground h-4 w-4 shrink-0 transition-transform duration-200",
                          isOpen && "text-primary rotate-90",
                        )}
                        strokeWidth={2}
                      />
                      <span className="text-foreground truncate text-xs font-medium sm:text-sm">
                        {preview}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(report)}
                        title="Editar reporte"
                        aria-label="Editar reporte"
                        className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-primary cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(report.id)}
                        title="Eliminar reporte"
                        aria-label="Eliminar reporte"
                        className="text-muted-foreground hover:bg-status-alert-soft hover:text-status-alert focus-visible:ring-primary cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  {isOpen ? (
                    <div className="border-border bg-muted/40 border-t px-4 py-3 sm:px-9">
                      <div
                        className="report-content text-foreground text-sm leading-relaxed"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeReportHtml(report.contentHtml),
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </Card>
  );
}
