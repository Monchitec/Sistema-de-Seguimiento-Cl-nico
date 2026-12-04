export type FamilyNotifyStatus = "informed" | "not_informed" | "unregistered";

export type FamilyFilter = "all" | FamilyNotifyStatus;

export interface FamilyContactRecord {
  patientId: string;
  status: FamilyNotifyStatus;
  updatedAt?: string;
  note?: string;
}
