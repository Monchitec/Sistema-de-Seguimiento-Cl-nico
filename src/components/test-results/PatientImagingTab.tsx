"use client";

import { useMemo } from "react";
import {
  CalendarDays,
  Eye,
  FileImage,
  FileText,
  MessageSquareText,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/shared/ui/Badge";
import { Button } from "@/components/shared/ui/Button";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";
import { formatDateDMY } from "@/lib/dates";
import type { Patient } from "@/types/patient";
import type { PendingAttachment, PendingTask } from "@/types/pending";

export interface PatientImagingTabProps {
  patient: Patient;
  tasks: readonly PendingTask[];
  onOpenAttachmentsModal: (initialAttachmentId?: string) => void;
}

interface ImagingEntry {
  id: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  attachment: PendingAttachment;
}

export function PatientImagingTab({
  patient,
  tasks,
  onOpenAttachmentsModal,
}: PatientImagingTabProps) {
  const entries = useMemo<ImagingEntry[]>(() => {
    const list: ImagingEntry[] = [];

    for (const att of patient.attachments ?? []) {
      list.push({
        id: att.id,
        title: att.label?.trim() || att.name,
        subtitle: "Adjunto directo del paciente",
        dateLabel: formatDateDMY(att.createdAt.slice(0, 10)),
        attachment: att,
      });
    }

    for (const task of tasks) {
      for (const att of task.attachments ?? []) {
        list.push({
          id: att.id,
          title: task.title,
          subtitle: att.name,
          dateLabel: formatDateDMY(task.scheduledDate),
          attachment: att,
        });
      }
    }

    return list;
  }, [patient.attachments, tasks]);

  if (entries.length === 0) {
    return (
      <Card className="animate-fade-up p-6 sm:p-10">
        <EmptyState
          icon={<FileImage className="h-7 w-7" strokeWidth={1.75} />}
          title="Sin imágenes ni estudios adjuntos"
          description="Sube radiografías, tomografías, ecografías o informes en PDF para visualizarlos aquí con zoom y notas clínicas."
          action={
            <Button onClick={() => onOpenAttachmentsModal()}>
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>Adjuntar imagen o PDF</span>
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-xs">
          Estudios de imagenología, EKG y documentos PDF vinculados al paciente.
        </p>
        <Button size="sm" onClick={() => onOpenAttachmentsModal()}>
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Adjuntar estudio</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map((entry, index) => {
          const isPdf = entry.attachment.kind === "pdf";
          return (
            <Card
              key={entry.id}
              style={{ animationDelay: `${index * 45}ms` }}
              className="animate-fade-up group hover:border-primary-border flex flex-col justify-between p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="bg-primary-soft text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                    {isPdf ? (
                      <FileText className="h-5 w-5" strokeWidth={1.75} />
                    ) : (
                      <FileImage className="h-5 w-5" strokeWidth={1.75} />
                    )}
                  </div>
                  <Badge variant={isPdf ? "neutral" : "primary"}>
                    {isPdf ? "Documento PDF" : "Imagen"}
                  </Badge>
                </div>

                <h3 className="text-foreground mt-3 line-clamp-2 text-sm font-bold">
                  {entry.title}
                </h3>
                <p className="text-muted-foreground mt-0.5 truncate text-xs">
                  {entry.subtitle}
                </p>

                <div className="text-muted-foreground mt-2 inline-flex items-center gap-1 text-xs tabular-nums">
                  <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{entry.dateLabel}</span>
                </div>

                {entry.attachment.reportNote ? (
                  <div className="border-border bg-muted/60 text-foreground mt-3 flex items-start gap-1.5 rounded-xl border p-2.5 text-xs">
                    <MessageSquareText
                      className="text-primary mt-0.5 h-3.5 w-3.5 shrink-0"
                      strokeWidth={1.75}
                    />
                    <span className="line-clamp-2">
                      {entry.attachment.reportNote}
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="mt-4 pt-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onOpenAttachmentsModal(entry.id)}
                  className="w-full"
                >
                  <Eye className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Abrir visor e informe</span>
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
