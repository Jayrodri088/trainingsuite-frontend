"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks";
import { siteFonts } from "@/lib/fonts";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const auth = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (auth.isLoading) return;
    if (!auth.isAuthenticated) {
      router.replace("/login?redirect=/dashboard");
      return;
    }
    if (auth.user && !auth.user.portalAccessPaidAt) {
      router.replace("/complete-access");
    }
  }, [auth.isLoading, auth.isAuthenticated, auth.user, router]);

  const hasAccess =
    auth.isAuthenticated && auth.user && !!auth.user.portalAccessPaidAt;
  if (!auth.isLoading && (!auth.isAuthenticated || !hasAccess)) {
    return null;
  }

  return (
    <div className={cn(siteFonts, "dash min-h-screen bg-[#F1F5FB] text-[#0B1A44]")}>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <DashboardSidebar
          collapsed={sidebarCollapsed}
          onCollapse={setSidebarCollapsed}
        />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className={cn(siteFonts, "site-sheet w-[320px] max-w-[85vw] border-0 bg-[#00329C] p-0 text-white")} onOpenAutoFocus={(e) => e.preventDefault()}>
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          {/* Close the sheet when a nav link is tapped. */}
          <div onClick={(e) => (e.target as HTMLElement).closest("a") && setMobileMenuOpen(false)}>
            <DashboardSidebar className="w-[320px] max-w-[85vw]" />
          </div>
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-200",
          sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-[280px]"
        )}
      >
        <DashboardHeader onMenuClick={() => setMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}
