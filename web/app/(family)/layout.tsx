import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ChatDock } from "@/components/chat-dock";
import { DemoFlow } from "@/components/demo-flow";
import { ParentProvider } from "@/lib/wisprcare";
import { AppSidebar, TopBar } from "./ui";
import { ApprovalBanner } from "./tasks";

export const metadata: Metadata = {
  title: "WisprCare for Family",
  description: "How Amma and Appa are doing today, and how WisprCare looks after them.",
};

/** WisprCare for Family: the sidebar, top bar and chat dock around every family page. The elder's screens don't use it. */
export default function FamilyLayout({ children }: { children: ReactNode }) {
  return (
    <ParentProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="bg-background transition-[padding] duration-200 min-[1200px]:pr-[var(--chat-w,0px)]">
          <Suspense><TopBar /></Suspense>
          <ApprovalBanner />
          <div className="mx-auto w-full max-w-[1120px] px-4 pb-36 pt-2 sm:px-8">{children}</div>
          <ChatDock />
          <DemoFlow />
        </SidebarInset>
      </SidebarProvider>
    </ParentProvider>
  );
}
