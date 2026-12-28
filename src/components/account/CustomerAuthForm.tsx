"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { validateGmailMessage } from "@/lib/gmail";

export interface AuthenticatedCustomer {
  customerId: string;
  fullName: string;
  email: string;
}

export function CustomerAuthForm({
  onSuccess,
  heading = "Sign In to Continue",
  subtitle = "Use a valid @gmail.com address. Purchased books and download links are delivered straight to your Gmail.",
  initialMode = "login",
}: {
  onSuccess: (customer: AuthenticatedCustomer) => void;
  heading?: string;
  subtitle?: string;
  initialMode?: "login" | "register";
}) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const liveGmailError = email.trim() ? validateGmailMessage(email) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const gmailErr = validateGmailMessage(email);
    if (gmailErr) {
      setError(gmailErr);
      return;
    }

    if (mode === "register" && fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (mode === "register" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        mode === "register" ? "/api/customer/register" : "/api/customer/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? { fullName: fullName.trim(), email: email.trim().toLowerCase(), password }
            : { email: email.trim().toLowerCase(), password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setSubmitting(false);
        return;
      }
      onSuccess(data.customer);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#EFEBE3]/75 border border-[#20201E]/12 p-7 sm:p-10 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#A66B4B]">
          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
          Gmail Reader Account
        </div>
        <h2 className="font-serif text-3xl text-[#20201E]">{heading}</h2>
        <p className="text-sm text-[#5C5852] leading-relaxed">{subtitle}</p>
      </div>

      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-2 border border-[#20201E]/15 bg-[#F8F6F1] p-1">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
          }}
          className={`py-2.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors ${
            mode === "login"
              ? "bg-[#20201E] text-[#F8F6F1]"
              : "text-[#5C5852] hover:text-[#20201E]"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError("");
          }}
          className={`py-2.5 text-xs uppercase tracking-[0.16em] font-medium transition-colors ${
            mode === "register"
              ? "bg-[#20201E] text-[#F8F6F1]"
              : "text-[#5C5852] hover:text-[#20201E]"
          }`}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {mode === "register" && (
          <div>
            <label htmlFor="cust-name" className="editorial-label">
              Full Name *
            </label>
            <input
              id="cust-name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="editorial-input"
              placeholder="Your full name"
            />
          </div>
        )}

        <div>
          <label htmlFor="cust-gmail" className="editorial-label">
            Gmail Address (@gmail.com only) *
          </label>
          <input
            id="cust-gmail"
            type="email"
            required
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="yourname@gmail.com"
            className="editorial-input"
            aria-invalid={Boolean(liveGmailError)}
          />
          {liveGmailError && (
            <p className="mt-1.5 text-xs text-[#9E2A2B]">{liveGmailError}</p>
          )}
        </div>

        <div>
          <label htmlFor="cust-password" className="editorial-label">
            Password {mode === "register" ? "(min 8 characters) *" : "*"}
          </label>
          <div className="relative">
            <input
              id="cust-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete={mode === "register" ? "new-password" : "current-password"}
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
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-[#7A1E1F] bg-[#9E2A2B]/10 border border-[#9E2A2B]/25 px-3.5 py-2.5"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
        >
          {submitting
            ? "Please wait..."
            : mode === "register"
            ? "Create Gmail Account"
            : "Sign In"}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>

      <div className="flex items-start gap-2 text-[11px] text-[#77736D] pt-2 border-t border-[#20201E]/10 leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[#A66B4B] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Only valid <code>@gmail.com</code> addresses can register and order. Your password is encrypted with scrypt and your session is stored securely via HTTP-only cookies.
        </span>
      </div>
    </div>
  );
}
