"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Check } from "lucide-react";
import type { NewPatientPayload } from "@/components/shared/providers/PendingStoreProvider";
import { Button } from "@/components/shared/ui/Button";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { cn } from "@/lib/cn";
import { getTodayIsoDate } from "@/lib/dates";
import type { Patient, PatientSide } from "@/types/patient";

export interface AddPatientModalProps {
  open: boolean;
  defaultDate: string;
  defaultSide?: PatientSide;
  editingPatient?: Patient | null;
  onClose: () => void;
  onAddPatient: (patient: NewPatientPayload) => void;
  onAddPatientAndPending: (
    patient: NewPatientPayload,
    title: string,
    scheduledDate: string,
  ) => void;
  onUpdatePatient?: (patientId: string, patient: NewPatientPayload) => void;
}

export function AddPatientModal({
  open,
  defaultDate,
  defaultSide,
  editingPatient,
  onClose,
  onAddPatient,
  onAddPatientAndPending,
  onUpdatePatient,
}: AddPatientModalProps) {
  const isEditing = Boolean(editingPatient);
  const [dni, setDni] = useState(editingPatient?.dni ?? "");
  const [bedNumber, setBedNumber] = useState(
    editingPatient?.bedNumber.replace(/^Cama\s+/i, "") ?? "",
  );
  const [side, setSide] = useState<PatientSide>(
    editingPatient?.side ?? defaultSide ?? "A",
  );
  const [phone, setPhone] = useState(editingPatient?.phone ?? "");
  const [firstName, setFirstName] = useState(editingPatient?.firstName ?? "");
  const [lastName, setLastName] = useState(editingPatient?.lastName ?? "");
  const [includeFirstPending, setIncludeFirstPending] = useState(false);
  const [pendingTitle, setPendingTitle] = useState("");
  const [pendingDate, setPendingDate] = useState(defaultDate);

  const effectiveDate = pendingDate || defaultDate;

  function resetForm() {
    setDni("");
    setBedNumber("");
    setSide(defaultSide ?? "A");
    setPhone("");
    setFirstName("");
    setLastName("");
    setIncludeFirstPending(false);
    setPendingTitle("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !dni.trim() ||
      !bedNumber.trim() ||
      !firstName.trim() ||
      !lastName.trim()
    ) {
      return;
    }

    const cleanBed = bedNumber.trim();
    const payload: NewPatientPayload = {
      dni: dni.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      bedNumber: cleanBed.toLowerCase().startsWith("cama")
        ? cleanBed
        : `Cama ${cleanBed}`,
      phone: phone.trim() || undefined,
      side,
    };

    if (editingPatient && onUpdatePatient) {
      onUpdatePatient(editingPatient.id, payload);
    } else if (includeFirstPending && pendingTitle.trim()) {
      onAddPatientAndPending(
        payload,
        pendingTitle.trim(),
        effectiveDate || getTodayIsoDate(),
      );
    } else {
      onAddPatient(payload);
    }

    resetForm();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={
        isEditing ? "Editar Datos del Paciente" : "Registrar Nuevo Paciente"
      }
      subtitle={
        isEditing
          ? "Modifica los datos clínicos del paciente."
          : "Ingresa los datos del paciente y opcionalmente registra su primer pendiente."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="patient-dni"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              HCL (máx. 5 dígitos)
            </label>
            <Input
              id="patient-dni"
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={dni}
              onChange={(event) =>
                setDni(event.target.value.replace(/\D/g, "").slice(0, 5))
              }
              placeholder="Ej. 45819"
              required
              className="font-mono tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="patient-bed"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Nro. de Cama
            </label>
            <Input
              id="patient-bed"
              type="text"
              value={bedNumber}
              onChange={(event) => setBedNumber(event.target.value)}
              placeholder="Ej. 304-A"
              required
              className="tabular-nums"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="patient-first-name"
            className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
          >
            Nombres
          </label>
          <Input
            id="patient-first-name"
            type="text"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            placeholder="Ej. Luis Alberto"
            required
          />
        </div>

          <div>
            <label
              htmlFor="patient-last-name"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Apellidos
            </label>
            <Input
              id="patient-last-name"
              type="text"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              placeholder="Ej. Morales Campos"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="patient-phone"
                className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
              >
                Teléfono (opcional)
              </label>
              <Input
                id="patient-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Ej. 987 654 321"
                className="tabular-nums"
              />
            </div>

            <div>
              <span className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase">
                Lado
              </span>
              <div
                className="border-border bg-muted grid grid-cols-2 items-center gap-1 rounded-xl border p-1"
                role="radiogroup"
                aria-label="Seleccionar lado del paciente"
              >
                {(["A", "Z"] as const).map((option) => {
                  const selected = side === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSide(option)}
                      className={cn(
                        "cursor-pointer rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                        selected
                          ? "border-border bg-card text-foreground border font-semibold shadow-xs"
                          : "text-muted-foreground hover:text-foreground font-medium",
                      )}
                    >
                      Lado {option}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

        {/* Opción para registrar un primer pendiente en el mismo paso (solo al crear) */}
        {!isEditing ? (
          <div className="border-border bg-muted space-y-3 rounded-xl border p-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={includeFirstPending}
            onClick={() => setIncludeFirstPending((prev) => !prev)}
            className="text-foreground focus-visible:ring-primary flex w-full cursor-pointer items-center gap-2.5 rounded-lg text-left text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none"
          >
            <span
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                includeFirstPending
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card",
              )}
            >
              {includeFirstPending ? (
                <Check className="h-3 w-3" strokeWidth={2.5} />
              ) : null}
            </span>
            <span>¿Agregar un primer pendiente ahora?</span>
          </button>

          {includeFirstPending ? (
            <div className="grid grid-cols-1 gap-2.5 pt-0.5 sm:grid-cols-5">
              <div className="sm:col-span-3">
                <label
                  htmlFor="first-pending-title"
                  className="text-muted-foreground mb-1 block text-xs font-semibold tracking-wide uppercase"
                >
                  Pendiente / Estudio
                </label>
                <Input
                  id="first-pending-title"
                  type="text"
                  value={pendingTitle}
                  onChange={(event) => setPendingTitle(event.target.value)}
                  placeholder="Ej. Tomografía s/c"
                  required
                  className="bg-card"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="first-pending-date"
                  className="text-muted-foreground mb-1 block text-xs font-semibold tracking-wide uppercase"
                >
                  Fecha
                </label>
                <Input
                  id="first-pending-date"
                  type="date"
                  value={effectiveDate}
                  onChange={(event) => setPendingDate(event.target.value)}
                  required
                  className="bg-card tabular-nums"
                />
              </div>
            </div>
          ) : null}
        </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" size="sm">
            {isEditing
              ? "Guardar cambios"
              : includeFirstPending
                ? "Registrar paciente y pendiente"
                : "Registrar paciente"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
