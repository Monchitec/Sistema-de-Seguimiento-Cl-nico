"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/shared/ui/Button";
import { Modal } from "@/components/shared/ui/Modal";

export interface ConfirmDeleteModalProps {
  open: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteModal({
  open,
  title = "¿Está seguro de eliminar?",
  description = "Esta acción no se puede deshacer.",
  confirmLabel = "Sí, eliminar",
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      size="md"
      title={
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <AlertTriangle className="h-5 w-5 shrink-0" strokeWidth={2} />
          <span>{title}</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="bg-red-600 text-white hover:bg-red-700"
            onClick={() => {
              onConfirm();
              onCancel();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-muted-foreground text-sm leading-relaxed">
        {description}
      </p>
    </Modal>
  );
}
