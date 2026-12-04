import type { Metadata } from "next";
import { ReportsView } from "@/components/reports/ReportsView";

export const metadata: Metadata = {
  title: "Interacciones y Reportes",
  description:
    "Anotaciones médicas con formato enriquecido e historial cronológico.",
};

export default function ReportsPage() {
  return <ReportsView />;
}
