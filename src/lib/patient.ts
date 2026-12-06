import type {
  MaritalStatus,
  Patient,
  PatientRace,
  PatientSex,
} from "@/types/patient";

export interface RaceOption {
  value: PatientRace;
  initial: string;
  label: string;
}

export const RACE_OPTIONS: readonly RaceOption[] = [
  { value: "blanco", initial: "B", label: "Blanco" },
  { value: "negro", initial: "N", label: "Negro" },
  { value: "indigena", initial: "I", label: "Indígena" },
  { value: "asiatico", initial: "A", label: "Asiático" },
  { value: "mestizo", initial: "M", label: "Mestizo" },
] as const;

export const MARITAL_STATUS_OPTIONS: readonly {
  value: MaritalStatus;
  label: string;
}[] = [
  { value: "soltero", label: "Soltero" },
  { value: "casado", label: "Casado" },
  { value: "viudo", label: "Viudo" },
  { value: "divorciado", label: "Divorciado" },
] as const;

export const SEX_OPTIONS: readonly { value: PatientSex; label: string }[] = [
  { value: "F", label: "Femenino (F)" },
  { value: "M", label: "Masculino (M)" },
] as const;

export function getRaceInfo(race?: PatientRace): RaceOption | null {
  if (!race) return null;
  return RACE_OPTIONS.find((item) => item.value === race) ?? null;
}

export function getMaritalStatusLabel(status?: MaritalStatus): string | null {
  if (!status) return null;
  return (
    MARITAL_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? null
  );
}

export function getPatientLastName(
  patient: Pick<Patient, "paternalLastName" | "maternalLastName"> & {
    lastName?: string;
  },
): string {
  const combined = [patient.paternalLastName, patient.maternalLastName]
    .map((part) => part?.trim() ?? "")
    .filter(Boolean)
    .join(" ");
  if (combined) return combined;
  return patient.lastName?.trim() ?? "";
}

export function getPatientFullName(
  patient: Pick<
    Patient,
    "firstName" | "paternalLastName" | "maternalLastName"
  > & { lastName?: string },
): string {
  const last = getPatientLastName(patient);
  return [patient.firstName.trim(), last].filter(Boolean).join(" ");
}

export function splitLegacyLastName(lastName: string): {
  paternalLastName: string;
  maternalLastName: string;
} {
  const parts = lastName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { paternalLastName: "", maternalLastName: "" };
  }
  if (parts.length === 1) {
    return { paternalLastName: parts[0], maternalLastName: "" };
  }
  return {
    paternalLastName: parts[0],
    maternalLastName: parts.slice(1).join(" "),
  };
}

export function calculateAgeYears(birthDate?: string): number | null {
  if (!birthDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const now = new Date();
  let age = now.getFullYear() - year;
  const currentMonth = now.getMonth() + 1;
  if (currentMonth < month || (currentMonth === month && now.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : null;
}
