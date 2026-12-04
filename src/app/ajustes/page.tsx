import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/SettingsView";

export const metadata: Metadata = {
  title: "Ajustes",
  description:
    "Configuración de modo claro/oscuro, paletas temáticas y densidad de vista.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
