"use client";

import { useState } from "react";
import { ChevronRight, FileText, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { cn } from "@/lib/cn";
import { formatDateDMY } from "@/lib/dates";
import { sanitizeReportHtml } from "@/lib/sanitizeHtml";
import type { Patient } from "@/types/patient";
import type { ClinicalReport } from "@/types/report";

export interface ReportHistoryListProps {
  reports: ClinicalReport[];
  patientsById: Record<string, Patient>;
  onEdit: (report: ClinicalReport) => void;
  onDelete: (reportId: string) => void;
}

export function ReportHistoryList({
  reports,
  patientsById,
  onEdit,
  onDelete,
}: ReportHistoryListProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  if (reports.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<FileText className="h-6 w-6" strokeWidth={1.75} />}
          title="Sin reportes guardados"
          description="Usa el editor superior para registrar anotaciones clínicas o reportes de guardia."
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
      {reports.map((report) => {
        const patient = report.patientId
          ? patientsById[report.patientId]
          : undefined;
        const headerLabel = patient
          ? `${patient.firstName} ${patient.lastName} · ${patient.bedNumber}`
          : "Nota general del turno";
        const isOpen = Boolean(expandedIds[report.id]);

        return (
          <div key={report.id}>
            <div className="hover:bg-card-hover flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleItem(report.id)}
                className="focus-visible:ring-primary flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-2 rounded-lg text-left focus-visible:ring-2 focus-visible:outline-none"
              >
                <ChevronRight
                  className={cn(
                    "text-muted-foreground h-4 w-4 shrink-0 transition-transform duration-200",
                    isOpen && "text-primary rotate-90",
                  )}
                  strokeWidth={2}
                />
                <Badge variant={patient ? "primary" : "neutral"}>
                  {headerLabel}
                </Badge>
                <span className="text-muted-foreground text-xs font-medium tabular-nums">
                  {formatDateDMY(report.date)}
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
              <div className="border-border bg-muted border-t px-4 py-3 sm:px-9">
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
    </Card>
  );
}
