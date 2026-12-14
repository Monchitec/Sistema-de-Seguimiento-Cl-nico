import { FileText } from "lucide-react";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";

export default function FormatosPage() {
  return (
    <section aria-label="Módulo de Formatos" className="space-y-4">
      <Card className="p-8">
        <EmptyState
          icon={<FileText className="h-7 w-7" strokeWidth={1.75} />}
          title="Formatos"
          description="Módulo en preparación para plantillas y formatos clínicos."
        />
      </Card>
    </section>
  );
}
