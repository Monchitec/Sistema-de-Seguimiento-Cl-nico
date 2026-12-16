"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import {
  usePendingStore,
  type NewPatientPayload,
} from "@/components/shared/providers/PendingStoreProvider";
import { Button } from "@/components/shared/ui/Button";
import { Input } from "@/components/shared/ui/Input";
import { Modal } from "@/components/shared/ui/Modal";
import { SingleFootIcon } from "@/components/shared/ui/SingleFootIcon";
import { cn } from "@/lib/cn";
import { getTodayIsoDate } from "@/lib/dates";
import {
  MARITAL_STATUS_OPTIONS,
  RACE_OPTIONS,
  SEX_OPTIONS,
} from "@/lib/patient";
import type {
  MaritalStatus,
  Patient,
  PatientRace,
  PatientSex,
  PatientSide,
} from "@/types/patient";

export interface AddPatientModalProps {
  open: boolean;
  defaultDate: string;
  defaultSide?: PatientSide;
  initialBedNumber?: string;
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

const PATIENT_FORM_ID = "patient-record-form";

function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-status-alert ml-0.5 font-bold">
      *
    </span>
  );
}

export function AddPatientModal({
  open,
  defaultDate,
  defaultSide,
  initialBedNumber,
  editingPatient,
  onClose,
  onAddPatient,
  onAddPatientAndPending,
  onUpdatePatient,
}: AddPatientModalProps) {
  const isEditing = Boolean(editingPatient);
  const { beds, patients } = usePendingStore();
  const [dni, setDni] = useState(editingPatient?.dni ?? "");
  const [bedNumber, setBedNumber] = useState(
    editingPatient?.bedNumber ?? initialBedNumber ?? "",
  );
  const [side, setSide] = useState<PatientSide | "">(
    editingPatient?.side ?? defaultSide ?? "",
  );
  const [isBedPickerOpen, setIsBedPickerOpen] = useState(false);
  const [hasDiabeticFoot, setHasDiabeticFoot] = useState(false);
  const bedPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isBedPickerOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        bedPickerRef.current &&
        !bedPickerRef.current.contains(event.target as Node)
      ) {
        setIsBedPickerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isBedPickerOpen]);

  const occupiedBedLabels = useMemo(() => {
    const occupied = new Set<string>();
    for (const patient of patients) {
      if (patient.status === "discharged") continue;
      if (editingPatient && patient.id === editingPatient.id) continue;
      const clean = patient.bedNumber
        .replace(/^Cama\s+/i, "")
        .trim()
        .toLowerCase();
      if (clean) occupied.add(clean);
    }
    return occupied;
  }, [patients, editingPatient]);

  const availableBedsForSide = useMemo(
    () =>
      side
        ? beds.filter(
            (bed) =>
              bed.side === side &&
              !occupiedBedLabels.has(
                bed.label
                  .replace(/^Cama\s+/i, "")
                  .trim()
                  .toLowerCase(),
              ),
          )
        : [],
    [beds, side, occupiedBedLabels],
  );
  const [firstName, setFirstName] = useState(editingPatient?.firstName ?? "");
  const [paternalLastName, setPaternalLastName] = useState(
    editingPatient?.paternalLastName ?? "",
  );
  const [maternalLastName, setMaternalLastName] = useState(
    editingPatient?.maternalLastName ?? "",
  );
  const [admissionDate, setAdmissionDate] = useState(
    editingPatient?.admissionDate ?? (defaultDate || getTodayIsoDate()),
  );
  const [birthDate, setBirthDate] = useState(editingPatient?.birthDate ?? "");
  const [sex, setSex] = useState<PatientSex | undefined>(editingPatient?.sex);
  const [race, setRace] = useState<PatientRace | undefined>(
    editingPatient?.race,
  );
  const [occupation, setOccupation] = useState(
    editingPatient?.occupation ?? "",
  );
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus | "">(
    editingPatient?.maritalStatus ?? "",
  );
  const [phone, setPhone] = useState(editingPatient?.phone ?? "");
  const [address, setAddress] = useState(editingPatient?.address ?? "");
  const [drugAllergies, setDrugAllergies] = useState(
    editingPatient?.drugAllergies ?? "",
  );
  const [admissionNote, setAdmissionNote] = useState(
    editingPatient?.admissionNote ?? "",
  );
  const [includeFirstPending, setIncludeFirstPending] = useState(false);
  const [pendingTitle, setPendingTitle] = useState("");
  const [pendingDate, setPendingDate] = useState(defaultDate);

  const effectiveDate = pendingDate || defaultDate;

  function resetForm() {
    setDni("");
    setBedNumber("");
    setSide(defaultSide ?? "");
    setFirstName("");
    setPaternalLastName("");
    setMaternalLastName("");
    setAdmissionDate(defaultDate || getTodayIsoDate());
    setBirthDate("");
    setSex(undefined);
    setRace(undefined);
    setOccupation("");
    setMaritalStatus("");
    setPhone("");
    setAddress("");
    setAdmissionNote("");
    setIncludeFirstPending(false);
    setPendingTitle("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !dni.trim() ||
      !side ||
      !bedNumber.trim() ||
      !firstName.trim() ||
      !paternalLastName.trim() ||
      !maternalLastName.trim()
    ) {
      return;
    }

    const cleanBed = bedNumber.trim();
    const payload: NewPatientPayload = {
      dni: dni.trim(),
      firstName: firstName.trim(),
      paternalLastName: paternalLastName.trim(),
      maternalLastName: maternalLastName.trim(),
      bedNumber: cleanBed.toLowerCase().startsWith("cama")
        ? cleanBed
        : `Cama ${cleanBed}`,
      phone: phone.trim() || undefined,
      side,
      admissionDate: admissionDate.trim() || undefined,
      birthDate: birthDate.trim() || undefined,
      race,
      occupation: occupation.trim() || undefined,
      maritalStatus: maritalStatus || undefined,
      address: address.trim() || undefined,
      sex,
      drugAllergies: drugAllergies.trim() || undefined,
      admissionNote: admissionNote.trim() || undefined,
      hasDiabeticFoot: !isEditing ? hasDiabeticFoot : undefined,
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
      size="lg"
      title={
        isEditing ? "Editar Datos del Paciente" : "Registrar Nuevo Paciente"
      }
      subtitle={
        isEditing
          ? "Modifica los datos clínicos y demográficos del paciente."
          : "Ingresa los datos del paciente y opcionalmente registra su primer pendiente."
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground text-[11px]">
            <RequiredMark /> Campos obligatorios
          </span>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" form={PATIENT_FORM_ID} size="sm">
              {isEditing
                ? "Guardar cambios"
                : includeFirstPending
                  ? "Registrar paciente y pendiente"
                  : "Registrar paciente"}
            </Button>
          </div>
        </div>
      }
    >
      <form
        id={PATIENT_FORM_ID}
        onSubmit={handleSubmit}
        className="space-y-3.5"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="patient-dni"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              DNI
              <RequiredMark />
            </label>
            <Input
              id="patient-dni"
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={dni}
              onChange={(event) => {
                const nextDni = event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 5);
                setDni(nextDni);
                if (!isEditing && nextDni.length >= 3) {
                  const match = [...patients]
                    .reverse()
                    .find((p) => p.dni.trim() === nextDni);
                  if (match) {
                    setFirstName(match.firstName);
                    setPaternalLastName(match.paternalLastName);
                    setMaternalLastName(match.maternalLastName);
                    setBirthDate(match.birthDate ?? "");
                    setSex(match.sex);
                    setRace(match.race);
                    setOccupation(match.occupation ?? "");
                    setMaritalStatus(match.maritalStatus ?? "");
                    setPhone(match.phone ?? "");
                    setAddress(match.address ?? "");
                  }
                }
              }}
              required
              className="font-mono tabular-nums"
            />
            {!isEditing &&
              dni.trim().length >= 3 &&
              patients.some((p) => p.dni.trim() === dni.trim()) && (
                <p className="text-primary mt-1 text-[11px] font-medium">
                  Reingreso: datos personales autocompletados del historial.
                </p>
              )}
          </div>
          <div>
            <label
              htmlFor="patient-side-select"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Lado
              <RequiredMark />
            </label>
            <select
              id="patient-side-select"
              value={side}
              onChange={(event) => {
                const nextSide = event.target.value as PatientSide | "";
                setSide(nextSide);
                setBedNumber("");
                setIsBedPickerOpen(false);
              }}
              required
              className="border-border bg-card text-foreground focus-visible:border-primary focus-visible:ring-ring w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
            >
              <option value="">Escoger lado</option>
              <option value="A">Lado A</option>
              <option value="Z">Lado Z</option>
            </select>
          </div>
          <div ref={bedPickerRef} className="relative">
            <label
              htmlFor="patient-bed-trigger"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Nro. de Cama
              <RequiredMark />
            </label>
            {beds.length > 0 ? (
              <>
                <button
                  id="patient-bed-trigger"
                  type="button"
                  disabled={!side}
                  onClick={() => {
                    if (!side) return;
                    setIsBedPickerOpen((prev) => !prev);
                  }}
                  aria-expanded={isBedPickerOpen}
                  className={cn(
                    "border-border bg-card focus-visible:border-primary focus-visible:ring-ring flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none",
                    side ? "cursor-pointer" : "cursor-not-allowed opacity-60",
                    bedNumber ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span className="truncate tabular-nums">
                    {bedNumber
                      ? bedNumber.toLowerCase().startsWith("cama")
                        ? bedNumber
                        : `Cama ${bedNumber}`
                      : "Elegir cama"}
                  </span>
                  <ChevronDown
                    className={cn(
                      "text-muted-foreground h-4 w-4 shrink-0 transition-transform",
                      isBedPickerOpen && "rotate-180",
                    )}
                    strokeWidth={1.85}
                  />
                </button>

                {isBedPickerOpen ? (
                  <div className="border-border bg-surface animate-fade-up absolute right-0 left-0 z-30 mt-1.5 rounded-2xl border p-2.5 shadow-xl">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-foreground text-[11px] font-bold tracking-wide uppercase">
                        Disponibles · Lado {side}
                      </span>
                      <span className="text-muted-foreground text-[11px] tabular-nums">
                        {availableBedsForSide.length} libres
                      </span>
                    </div>
                    {availableBedsForSide.length === 0 ? (
                      <div className="border-border bg-muted/50 text-muted-foreground rounded-xl border border-dashed px-3 py-3 text-center text-xs">
                        No hay camas disponibles en Lado {side}.
                      </div>
                    ) : (
                      <div className="grid max-h-48 grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
                        {availableBedsForSide.map((bed) => {
                          const isSelected =
                            bed.label
                              .replace(/^Cama\s+/i, "")
                              .trim()
                              .toLowerCase() ===
                            bedNumber
                              .replace(/^Cama\s+/i, "")
                              .trim()
                              .toLowerCase();
                          const shortCode = bed.label.replace(/^Cama\s+/i, "");
                          return (
                            <button
                              key={bed.id}
                              type="button"
                              onClick={() => {
                                setBedNumber(bed.label);
                                setSide(bed.side);
                                setIsBedPickerOpen(false);
                              }}
                              className={cn(
                                "focus-visible:ring-primary cursor-pointer rounded-xl border px-2 py-2 text-center text-xs font-bold tabular-nums transition-colors focus-visible:ring-2 focus-visible:outline-none",
                                isSelected
                                  ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                                  : "border-border bg-card text-foreground hover:border-primary-border hover:bg-primary-soft hover:text-primary",
                              )}
                            >
                              {shortCode}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : null}
              </>
            ) : (
              <Input
                id="patient-bed-trigger"
                type="text"
                value={bedNumber}
                onChange={(event) => setBedNumber(event.target.value)}
                required
                className="tabular-nums"
              />
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="patient-first-name"
            className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
          >
            Nombres
            <RequiredMark />
          </label>
          <Input
            id="patient-first-name"
            type="text"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="patient-paternal-last-name"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Apellido Paterno
              <RequiredMark />
            </label>
            <Input
              id="patient-paternal-last-name"
              type="text"
              value={paternalLastName}
              onChange={(event) => setPaternalLastName(event.target.value)}
              required
            />
          </div>
          <div>
            <label
              htmlFor="patient-maternal-last-name"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Apellido Materno
              <RequiredMark />
            </label>
            <Input
              id="patient-maternal-last-name"
              type="text"
              value={maternalLastName}
              onChange={(event) => setMaternalLastName(event.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="patient-admission-date"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Fecha de Ingreso
            </label>
            <Input
              id="patient-admission-date"
              type="date"
              value={admissionDate}
              onChange={(event) => setAdmissionDate(event.target.value)}
              className="tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="patient-birth-date"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Fecha de Nacimiento
            </label>
            <Input
              id="patient-birth-date"
              type="date"
              value={birthDate}
              onChange={(event) => setBirthDate(event.target.value)}
              className="tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase">
              Sexo
            </span>
            <div
              className="border-border bg-muted grid grid-cols-2 items-center gap-1 rounded-xl border p-1"
              role="radiogroup"
              aria-label="Seleccionar sexo del paciente"
            >
              {SEX_OPTIONS.map((option) => {
                const selected = sex === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSex(option.value)}
                    title={option.label}
                    className={cn(
                      "cursor-pointer rounded-lg px-2.5 py-1.5 text-xs transition-colors",
                      selected
                        ? "border-border bg-card text-foreground border font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground font-medium",
                    )}
                  >
                    {option.value}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="patient-race"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Raza
            </label>
            <select
              id="patient-race"
              value={race ?? ""}
              onChange={(event) =>
                setRace((event.target.value as PatientRace) || undefined)
              }
              className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-ring/30 h-9 w-full rounded-xl border px-3 text-sm transition-colors focus:ring-2 focus:outline-none"
            >
              <option value="">Sin especificar</option>
              {RACE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="patient-occupation"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Ocupación
            </label>
            <Input
              id="patient-occupation"
              type="text"
              value={occupation}
              onChange={(event) => setOccupation(event.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="patient-marital-status"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Estado Civil (opcional)
            </label>
            <select
              id="patient-marital-status"
              value={maritalStatus}
              onChange={(event) =>
                setMaritalStatus(event.target.value as MaritalStatus | "")
              }
              className="border-border bg-card text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-ring/30 h-9 w-full rounded-xl border px-3 text-sm transition-colors focus:ring-2 focus:outline-none"
            >
              <option value="">Sin especificar</option>
              {MARITAL_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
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
              className="tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="patient-address"
              className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
            >
              Dirección (opcional)
            </label>
            <Input
              id="patient-address"
              type="text"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </div>
        </div>

        {/* Opción de Pie Diabético para diagnóstico en HCL de Ingreso */}
        {!isEditing ? (
          <div className="border-border bg-muted rounded-xl border p-3">
            <button
              type="button"
              role="checkbox"
              aria-checked={hasDiabeticFoot}
              onClick={() => setHasDiabeticFoot((prev) => !prev)}
              className="text-foreground focus-visible:ring-primary flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg text-left text-xs font-semibold focus-visible:ring-2 focus-visible:outline-none"
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                    hasDiabeticFoot
                      ? "border-amber-500 bg-amber-500 text-white"
                      : "border-border bg-card",
                  )}
                >
                  {hasDiabeticFoot ? (
                    <Check className="h-3 w-3" strokeWidth={3} />
                  ) : null}
                </span>
                <SingleFootIcon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    hasDiabeticFoot
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground",
                  )}
                  strokeWidth={2}
                />
                <span>Pie Diabético</span>
              </span>
              <span className="text-muted-foreground text-[11px] font-normal">
                Se agrega como diagnóstico en HCL de Ingreso
              </span>
            </button>
          </div>
        ) : null}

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
                    <RequiredMark />
                  </label>
                  <Input
                    id="first-pending-title"
                    type="text"
                    value={pendingTitle}
                    onChange={(event) => setPendingTitle(event.target.value)}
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
                    <RequiredMark />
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

        <div className="pt-2">
          <label
            htmlFor="patient-drug-allergies"
            className="text-muted-foreground mb-1.5 block text-xs font-semibold tracking-wide uppercase"
          >
            Alergia a fármacos (Opcional)
          </label>
          <Input
            id="patient-drug-allergies"
            value={drugAllergies}
            onChange={(event) => setDrugAllergies(event.target.value)}
          />
        </div>

        <div className="pt-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="patient-admission-note"
              className="text-muted-foreground block text-xs font-semibold tracking-wide uppercase"
            >
              Nota de Ingreso (Opcional)
            </label>
            {admissionNote.trim().length > 0 ? (
              <button
                type="button"
                onClick={() => setAdmissionNote("")}
                className="text-status-alert hover:underline cursor-pointer text-[11px] font-medium"
              >
                Eliminar nota
              </button>
            ) : null}
          </div>
          <textarea
            id="patient-admission-note"
            rows={3}
            value={admissionNote}
            onChange={(event) => setAdmissionNote(event.target.value)}
            className="border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:ring-primary/20 w-full rounded-xl border px-3 py-2 text-sm transition-colors focus:ring-2 focus:outline-none"
          />
        </div>
      </form>
    </Modal>
  );
}
