"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/use-auth";

export default function HomePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      router.replace(isAuthenticated ? "/dashboard" : "/login");
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
      <div className="flex items-center gap-3 text-sm text-[#64748B]">
        <span className="h-2 w-2 rounded-full bg-[#4F46E5] animate-pulse" />
        <span>Loading TaskFlow...</span>
      </div>
    </main>
  );
}
