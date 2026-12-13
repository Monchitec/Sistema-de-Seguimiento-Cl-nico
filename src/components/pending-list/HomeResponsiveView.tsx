"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PendingListView } from "@/components/pending-list/PendingListView";
import { MobileModulesHome } from "@/components/shared/layout/MobileModulesHome";

export function HomeResponsiveView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showPatientsOnMobile = searchParams.get("vista") === "pacientes";

  useEffect(() => {
    if (showPatientsOnMobile) return;
    if (window.matchMedia("(min-width: 768px)").matches) {
      router.replace("/hc-ingreso");
    }
  }, [router, showPatientsOnMobile]);

  if (showPatientsOnMobile) {
    return <PendingListView />;
  }

  return (
    <div className="md:hidden">
      <MobileModulesHome />
    </div>
  );
}
