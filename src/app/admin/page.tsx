import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminAccessState } from "@/lib/auth";
import { getStoreSnapshot } from "@/lib/db";
import { getAuditLogs } from "@/lib/audit";
import { isKvConfigured } from "@/lib/kv";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Author Studio",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminPage() {
  const access = await getAdminAccessState();

  if (access.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (access.status === "authenticated_non_admin") {
    redirect("/admin/unauthorized");
  }
  if (access.status === "mfa_required") {
    redirect("/admin/login?step=mfa");
  }

  const [snapshot, auditLogs] = await Promise.all([
    getStoreSnapshot(),
    getAuditLogs(50),
  ]);

  return (
    <AdminDashboardClient
      initialData={snapshot}
      initialAuditLogs={auditLogs}
      adminEmail={access.session.email}
      authMode={access.session.mode}
      storageLabel={
        access.session.mode === "supabase"
          ? "Supabase Auth + RLS"
          : isKvConfigured()
          ? "Upstash Redis (Persistent)"
          : "Local JSON Store"
      }
      mfaEnrolled={access.session.mfaEnrolled}
    />
  );
}
