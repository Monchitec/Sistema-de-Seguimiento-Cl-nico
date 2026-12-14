import { ClipboardList } from "lucide-react";
import { Card } from "@/components/shared/ui/Card";
import { EmptyState } from "@/components/shared/ui/EmptyState";

export default function RpsPage() {
  return (
    <section aria-label="Módulo de RPS" className="space-y-4">
      <Card className="p-8">
        <EmptyState
          icon={<ClipboardList className="h-7 w-7" strokeWidth={1.75} />}
          title="RPS"
          description="Módulo en preparación."
        />
      </Card>
    </section>
  );
}
