import type { Metadata } from "next";
import { Suspense } from "react";
import { HcIngresoView } from "@/components/hc-ingreso/HcIngresoView";

export const metadata: Metadata = {
  title: "HCL y Nota de Ingreso | Sistema de Seguimiento Clínico (SSC)",
  description:
    "Confección de Historia Clínica de Ingreso y Nota de Ingreso con combos clínicos, integración de laboratorio, imágenes, pendientes y exportación a Microsoft Word (.docx).",
};

export default function HcIngresoPage() {
  return (
    <Suspense fallback={null}>
      <HcIngresoView />
    </Suspense>
  );
}
