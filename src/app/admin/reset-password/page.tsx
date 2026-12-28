"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Lock } from "lucide-react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update password.");
        setSaving(false);
        return;
      }
      setDone(true);
      window.setTimeout(() => router.push("/admin/login"), 1600);
    } catch {
      setError("Network error. Please try again.");
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] flex items-center justify-center px-5 py-16 editorial-paper">
      <div className="w-full max-w-md space-y-7">
        <div className="text-center space-y-2">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#A66B4B]">
            Update Credentials
          </p>
          <h1 className="font-serif text-3xl text-[#20201E]">
            Set a New Password
          </h1>
        </div>

        {done ? (
          <div className="bg-white border border-[#20201E]/12 p-8 text-center space-y-3">
            <Check className="w-7 h-7 text-[#5C6F63] mx-auto" />
            <p className="font-serif text-2xl">Password Updated</p>
            <p className="text-sm text-[#5C5852]">Redirecting to sign in...</p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-[#EFEBE3]/75 border border-[#20201E]/12 p-8 space-y-5"
          >
            <div>
              <label htmlFor="new-password" className="editorial-label">
                New Password (min 12 characters)
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="editorial-input"
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className="editorial-label">
                Confirm New Password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="editorial-input"
              />
            </div>
            {error && (
              <p role="alert" className="text-xs text-[#9E2A2B]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] py-3.5 text-xs uppercase tracking-[0.18em] hover:bg-[#A66B4B] transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              {saving ? "Updating..." : "Save New Password"}
            </button>
          </form>
        )}

        <div className="text-center">
          <Link href="/admin/login" className="text-xs uppercase tracking-[0.16em] text-[#77736D] hover:text-[#20201E]">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
