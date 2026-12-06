import type { Metadata } from "next";
import { Suspense } from "react";
import { EpicrisisView } from "@/components/epicrisis/EpicrisisView";

export const metadata: Metadata = {
  title: "Epicrisis | Sistema de Seguimiento Clínico (SSC)",
  description:
    "Registro clínico de Historia Clínica y Epicrisis con automatización de datos del paciente, integración de laboratorio y exportación PDF en 2 hojas.",
};

export default function EpicrisisPage() {
  return (
    <Suspense fallback={null}>
      <EpicrisisView />
    </Suspense>
  );
}
