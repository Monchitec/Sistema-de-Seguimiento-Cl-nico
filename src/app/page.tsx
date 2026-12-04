import type { Metadata } from "next";
import { PendingListView } from "@/components/pending-list/PendingListView";

export const metadata: Metadata = {
  title: "Lista de Pacientes",
  description:
    "Búsqueda dinámica, estado de pendientes y flujo secuencial por paciente.",
};

export default function HomePage() {
  return <PendingListView />;
}
