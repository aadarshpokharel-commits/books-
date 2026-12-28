import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminAccessState, isUsingLocalDefaultPassword } from "@/lib/auth";
import { getStoreSnapshot } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminLogin } from "@/components/admin/AdminLogin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administrator Sign In",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const params = await searchParams;
  const access = await getAdminAccessState();

  if (access.status === "authenticated_admin") {
    redirect("/admin");
  }
  if (access.status === "authenticated_non_admin") {
    redirect("/admin/unauthorized");
  }

  const snapshot = await getStoreSnapshot();
  const initialStep =
    access.status === "mfa_required" || params.step === "mfa"
      ? "mfa"
      : "credentials";

  return (
    <AdminLogin
      brandName={snapshot.siteSettings.brandName}
      mode={isSupabaseConfigured() ? "supabase" : "local"}
      isDefaultLocalPassword={isUsingLocalDefaultPassword()}
      initialStep={initialStep}
    />
  );
}
