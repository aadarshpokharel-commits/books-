"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  KeyRound,
  Lock,
  Trash2,
  Check,
  AlertTriangle,
  History,
} from "lucide-react";
import { AuditLogEntry } from "@/lib/audit";
import { formatDate } from "@/lib/format";

interface MfaFactor {
  id: string;
  friendlyName: string;
  status: string;
}

export function SecurityPanel({
  authMode,
  adminEmail,
  initialLogs,
  onNotify,
}: {
  authMode: "supabase" | "local";
  adminEmail: string;
  initialLogs: AuditLogEntry[];
  onNotify: (msg: string) => void;
}) {
  const [logs, setLogs] = useState<AuditLogEntry[]>(initialLogs);
  const [mfaSupported, setMfaSupported] = useState(authMode === "supabase");
  const [factors, setFactors] = useState<MfaFactor[]>([]);
  const [enrollData, setEnrollData] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [busy, setBusy] = useState(false);

  const loadMfaAndLogs = async () => {
    const [mfaRes, auditRes] = await Promise.all([
      fetch("/api/admin/mfa"),
      fetch("/api/admin/audit"),
    ]);
    if (mfaRes.ok) {
      const mfa = await mfaRes.json();
      setMfaSupported(Boolean(mfa.supported));
      setFactors(Array.isArray(mfa.factors) ? mfa.factors : []);
    }
    if (auditRes.ok) {
      const audit = await auditRes.json();
      if (Array.isArray(audit.logs)) setLogs(audit.logs);
    }
  };

  useEffect(() => {
    loadMfaAndLogs();
  }, []);

  const handleEnroll = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "enroll",
          friendlyName: "Author Authenticator",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Could not start 2FA enrollment.");
        return;
      }
      setEnrollData({
        factorId: data.factorId,
        qrCode: data.qrCode,
        secret: data.secret,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollData) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          factorId: enrollData.factorId,
          code: totpCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Invalid verification code.");
        return;
      }
      setEnrollData(null);
      setTotpCode("");
      onNotify("Two-Factor Authentication (TOTP) enabled.");
      await loadMfaAndLogs();
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFactor = async (factorId: string) => {
    if (!window.confirm("Remove this authenticator app factor?")) return;
    const res = await fetch(`/api/admin/mfa?factorId=${encodeURIComponent(factorId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onNotify("Removed authenticator factor.");
      await loadMfaAndLogs();
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#20201E]/10 pb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-1.5">
          Access Control &amp; Hardening
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl text-[#20201E]">
          Security &amp; 2FA
        </h2>
        <p className="text-sm text-[#77736D] mt-1">
          Signed in as <strong>{adminEmail}</strong>. Public admin registration is permanently disabled.
        </p>
      </div>

      {/* Security Posture Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#20201E]/10 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#5C6F63]">
            <ShieldCheck className="w-4 h-4" />
            Auth Backend
          </div>
          <p className="font-serif text-2xl text-[#20201E]">
            {authMode === "supabase" ? "Supabase Auth + RLS" : "Local Dev Session"}
          </p>
          <p className="text-xs text-[#77736D]">
            {authMode === "supabase"
              ? "Server-verified JWT + PostgreSQL Row Level Security active."
              : "Switch to Supabase env vars before production deployment."}
          </p>
        </div>

        <div className="bg-white border border-[#20201E]/10 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#A66B4B]">
            <Lock className="w-4 h-4" />
            Brute-Force Shield
          </div>
          <p className="font-serif text-2xl text-[#20201E]">
            5 attempts / 15m
          </p>
          <p className="text-xs text-[#77736D]">
            Sliding-window rate limiting + HTTP 429 lockout on login &amp; recovery.
          </p>
        </div>

        <div className="bg-white border border-[#20201E]/10 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#B59A72]">
            <KeyRound className="w-4 h-4" />
            Session Invalidation
          </div>
          <p className="font-serif text-2xl text-[#20201E]">
            Global Revocation
          </p>
          <p className="text-xs text-[#77736D]">
            Signing out immediately revokes session tokens server-side (HTTP-only cookie).
          </p>
        </div>
      </div>

      {/* Two-Factor Authentication (TOTP) */}
      <section className="bg-white border border-[#20201E]/10 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-2xl text-[#20201E]">
              Two-Factor Authentication (TOTP)
            </h3>
            <p className="text-sm text-[#5C5852] mt-1">
              Require a 6-digit authenticator app code (1Password, Google Authenticator, Authy) on every admin sign-in.
            </p>
          </div>
          {mfaSupported && !enrollData && (
            <button
              type="button"
              disabled={busy}
              onClick={handleEnroll}
              className="bg-[#20201E] text-[#F8F6F1] px-5 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors"
            >
              Enroll Authenticator
            </button>
          )}
        </div>

        {!mfaSupported ? (
          <div className="flex items-start gap-3 bg-[#EFEBE3]/70 border border-[#B59A72]/40 p-5 text-sm text-[#4F4C46]">
            <AlertTriangle className="w-5 h-5 text-[#A66B4B] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              TOTP Two-Factor Authentication uses <strong>Supabase MFA</strong>{" "}
              and activates automatically once <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{" "}
              <code>SUPABASE_SERVICE_ROLE_KEY</code> are set in <code>.env.local</code>.
            </p>
          </div>
        ) : enrollData ? (
          <form
            onSubmit={handleVerifyEnroll}
            className="bg-[#F8F6F1] border border-[#20201E]/12 p-6 space-y-4 max-w-md"
          >
            <p className="text-xs text-[#5C5852]">
              Scan this QR code in your authenticator app, or enter the setup key manually:
            </p>
            <div className="bg-white p-4 inline-block border border-[#20201E]/10">
              <img
                src={enrollData.qrCode}
                alt="TOTP QR Code"
                className="w-40 h-40"
              />
            </div>
            <p className="font-mono text-xs bg-white border border-[#20201E]/10 p-2 break-all">
              {enrollData.secret}
            </p>
            <div>
              <label htmlFor="enroll-totp" className="editorial-label">
                Verify 6-Digit Code
              </label>
              <input
                id="enroll-totp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                className="editorial-input font-mono tracking-[0.3em] text-center"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy || totpCode.length !== 6}
                className="bg-[#20201E] text-[#F8F6F1] px-5 py-2.5 text-xs uppercase tracking-[0.14em]"
              >
                Confirm &amp; Activate
              </button>
              <button
                type="button"
                onClick={() => setEnrollData(null)}
                className="border border-[#20201E]/20 px-4 py-2.5 text-xs uppercase"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : factors.length === 0 ? (
          <p className="text-sm text-[#77736D]">
            No authenticator apps enrolled yet. Enroll one above to enforce AAL2 verification.
          </p>
        ) : (
          <ul className="divide-y divide-[#20201E]/10">
            {factors.map((f) => (
              <li
                key={f.id}
                className="py-3.5 flex items-center justify-between gap-4 text-sm"
              >
                <div className="flex items-center gap-3">
                  <Check className="w-4 h-4 text-[#5C6F63]" />
                  <span className="font-medium">{f.friendlyName}</span>
                  <span className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#EFEBE3]">
                    {f.status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveFactor(f.id)}
                  className="text-xs text-[#9E2A2B] inline-flex items-center gap-1 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Audit Log */}
      <section className="bg-white border border-[#20201E]/10 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#A66B4B]" />
          <h3 className="font-serif text-2xl text-[#20201E]">
            Admin Security Audit Log
          </h3>
        </div>
        {logs.length === 0 ? (
          <p className="text-sm text-[#77736D]">
            Security events (sign-ins, failed attempts, logouts, MFA changes, book/order mutations) appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#20201E]/12 text-[10px] uppercase tracking-[0.16em] text-[#77736D]">
                  <th className="py-2.5 pr-4">Time</th>
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5 pr-4">Actor</th>
                  <th className="py-2.5 pr-4">Resource</th>
                  <th className="py-2.5">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#20201E]/8">
                {logs.slice(0, 25).map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 pr-4 text-[#77736D] whitespace-nowrap">
                      {formatDate(entry.createdAt)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[#20201E]">
                      {entry.action}
                    </td>
                    <td className="py-2.5 pr-4 text-[#4F4C46]">
                      {entry.actorEmail}
                    </td>
                    <td className="py-2.5 pr-4 text-[#77736D]">
                      {entry.resource || "—"}
                    </td>
                    <td className="py-2.5 font-mono text-[#77736D]">
                      {entry.ipAddress || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
