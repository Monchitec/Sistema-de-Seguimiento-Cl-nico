"use client";

import { useSearchParams } from "next/navigation";
import { PendingListView } from "@/components/pending-list/PendingListView";
import { MobileModulesHome } from "@/components/shared/layout/MobileModulesHome";

export function HomeResponsiveView() {
  const searchParams = useSearchParams();
  const showPatientsOnMobile = searchParams.get("vista") === "pacientes";

  if (showPatientsOnMobile) {
    return <PendingListView />;
  }

  return (
    <>
      <div className="md:hidden">
        <MobileModulesHome />
      </div>
      <div className="hidden md:block">
        <PendingListView />
      </div>
    </>
  );
}
