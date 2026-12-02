"use client";

import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LanguageSelector } from "@/components/language-selector";
import { useAuth } from "@/hooks";
import { siteFonts } from "@/lib/fonts";

export default function LearningLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const auth = useAuth();
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    if (auth.isLoading) return;
    if (!auth.isAuthenticated) {
      router.replace("/login");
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
    <QueryClientProvider client={queryClient}>
      <div className={`${siteFonts} dash min-h-screen bg-[#F1F5FB]`}>
        <div className="sticky top-0 z-30 flex justify-end bg-white px-4 py-2 sm:px-6">
          <LanguageSelector />
        </div>
        {children}
      </div>
    </QueryClientProvider>
  );
}
