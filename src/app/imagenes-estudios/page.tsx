import type { Metadata } from "next";
import { Suspense } from "react";
import { ImagingStudiesView } from "@/components/test-results/ImagingStudiesView";

export const metadata: Metadata = {
  title: "Imágenes y Estudios | Sistema de Seguimiento Clínico (SSC)",
  description:
    "Radiografías, tomografías, ecografías, documentos PDF e informes clínicos por paciente.",
};

export default function ImagenesEstudiosPage() {
  return (
    <Suspense fallback={null}>
      <ImagingStudiesView />
    </Suspense>
  );
}
