import type { Metadata } from "next";
import { Suspense } from "react";
import { TestResultsView } from "@/components/test-results/TestResultsView";

export const metadata: Metadata = {
  title: "Laboratorio | Sistema de Seguimiento Clínico (SSC)",
  description:
    "Resultados de laboratorio clínico, hemograma, hemoglobina, sábana evolutiva y tendencias interactivas por paciente.",
};

export default function LaboratorioPage() {
  return (
    <Suspense fallback={null}>
      <TestResultsView />
    </Suspense>
  );
}
