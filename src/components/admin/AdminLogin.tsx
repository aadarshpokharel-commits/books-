"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, Eye, EyeOff, KeyRound } from "lucide-react";

export function AdminLogin({
  brandName,
  mode,
  isDefaultLocalPassword,
  initialStep = "credentials",
}: {
  brandName: string;
  mode: "supabase" | "local";
  isDefaultLocalPassword: boolean;
  initialStep?: "credentials" | "mfa";
}) {
  const router = useRouter();
  const [step, setStep] = useState<"credentials" | "mfa">(initialStep);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.status === 403 && data.unauthorizedRole) {
        router.push("/admin/unauthorized");
        return;
      }
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      if (data.requiresMfa) {
        setStep("mfa");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", code: mfaCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid authenticator code.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error verifying code.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] flex flex-col items-center justify-center px-5 py-16 editorial-paper">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#EFEBE3] border border-[#20201E]/10 text-[10px] uppercase tracking-[0.22em] text-[#A66B4B]">
            <ShieldCheck className="w-3 h-3" />
            Protected Administration
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#20201E]">
            {brandName}
          </h1>
          <p className="text-sm text-[#77736D]">
            {step === "mfa"
              ? "Enter the 6-digit verification code from your authenticator app."
              : "Authorized administrator sign-in only. Public registration is disabled."}
          </p>
        </div>

        {step === "credentials" ? (
          <form
            onSubmit={handleCredentialsSubmit}
            className="bg-[#EFEBE3]/75 border border-[#20201E]/12 p-8 space-y-5"
          >
            <div>
              <label htmlFor="admin-email" className="editorial-label">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="editorial-input"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="admin-password"
                  className="editorial-label mb-0"
                >
                  Password
                </label>
                <Link
                  href="/admin/forgot-password"
                  className="text-[11px] text-[#A66B4B] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="editorial-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#77736D] hover:text-[#20201E]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs text-[#7A1E1F] bg-[#9E2A2B]/10 border border-[#9E2A2B]/25 px-3 py-2.5"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
            >
              <Lock className="w-3.5 h-3.5" />
              {loading ? "Verifying..." : "Sign In"}
            </button>

            {mode === "local" && isDefaultLocalPassword && (
              <div className="text-[11px] text-[#5C5852] bg-[#F8F6F1] border border-[#20201E]/10 p-3.5 leading-relaxed">
                <strong className="text-[#20201E]">Local Dev Notice:</strong>{" "}
                Connect Supabase Auth (<code>.env.local</code>) + run{" "}
                <code>scripts/create-admin.mjs</code> for production auth, RLS,
                password recovery, and TOTP 2FA.
              </div>
            )}
          </form>
        ) : (
          <form
            onSubmit={handleMfaSubmit}
            className="bg-[#EFEBE3]/75 border border-[#20201E]/12 p-8 space-y-5"
          >
            <div className="flex items-center gap-2 text-[#A66B4B] text-xs uppercase tracking-[0.16em]">
              <KeyRound className="w-4 h-4" />
              Two-Factor Verification
            </div>
            <div>
              <label htmlFor="mfa-code" className="editorial-label">
                6-Digit Authenticator Code
              </label>
              <input
                id="mfa-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                className="editorial-input font-mono text-center tracking-[0.35em] text-lg"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-[#9E2A2B]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || mfaCode.length !== 6}
              className="w-full bg-[#20201E] text-[#F8F6F1] py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
            >
              {loading ? "Verifying Code..." : "Verify & Continue"}
            </button>
          </form>
        )}

        <p className="text-center text-[11px] text-[#77736D]">
          Protected by server-side authorization, rate limiting, and Row Level Security.
        </p>
      </div>
    </div>
  );
}
