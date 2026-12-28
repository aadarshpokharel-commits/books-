"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function SignOutButton() {
  const router = useRouter();
  const handleSignOut = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className="inline-flex items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] px-6 py-3 text-xs uppercase tracking-[0.18em] hover:bg-[#A66B4B] transition-colors"
    >
      <LogOut className="w-3.5 h-3.5" />
      Sign Out &amp; Return to Login
    </button>
  );
}
