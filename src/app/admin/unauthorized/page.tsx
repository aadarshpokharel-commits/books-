import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { getAdminAccessState } from "@/lib/auth";
import { SignOutButton } from "@/components/admin/SignOutButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Unauthorized Access",
  robots: { index: false, follow: false, nocache: true },
};

export default async function UnauthorizedPage() {
  const access = await getAdminAccessState();
  const email =
    access.status === "authenticated_non_admin" ? access.email : null;

  return (
    <div className="min-h-screen bg-[#F8F6F1] flex items-center justify-center px-5 py-16 editorial-paper">
      <div className="w-full max-w-md bg-white border border-[#20201E]/12 p-9 sm:p-11 text-center space-y-6">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#9E2A2B]/10 flex items-center justify-center text-[#9E2A2B]">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#9E2A2B]">
            Access Denied · 403
          </p>
          <h1 className="font-serif text-3xl text-[#20201E]">
            Unauthorized Access
          </h1>
          <p className="text-sm text-[#5C5852] leading-relaxed">
            {email ? (
              <>
                The account <strong>{email}</strong> is signed in, but does not
                have administrator privileges for this workspace.
              </>
            ) : (
              "Your account does not have permission to access this administration area."
            )}
          </p>
        </div>
        <SignOutButton />
      </div>
    </div>
  );
}
