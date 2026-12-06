import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeResponsiveView } from "@/components/pending-list/HomeResponsiveView";

export const metadata: Metadata = {
  title: "Lista de Pacientes",
  description:
    "Búsqueda dinámica, estado de pendientes y flujo secuencial por paciente.",
};

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeResponsiveView />
    </Suspense>
  );
}
