import type { Metadata } from "next";
import { FamilyInfoView } from "@/components/family-info/FamilyInfoView";

export const metadata: Metadata = {
  title: "Información Familiar",
  description: "Registro de comunicación con familiares por paciente y cama.",
};

export default function FamilyInfoPage() {
  return <FamilyInfoView />;
}
