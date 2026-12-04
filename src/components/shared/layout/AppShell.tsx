import type { ReactNode } from "react";
import { SidebarNav } from "@/components/shared/layout/SidebarNav";
import { TopHeader } from "@/components/shared/layout/TopHeader";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col transition-colors md:flex-row">
      <SidebarNav />
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
        <TopHeader />
        <main className="mx-auto w-full max-w-[1800px] flex-1 p-4 sm:p-6 2xl:px-10 2xl:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
