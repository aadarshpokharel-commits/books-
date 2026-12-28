"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setMessage("");
    try {
      const res = await fetch("/api/admin/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Unable to send recovery email.");
      } else {
        setStatus("sent");
        setMessage(
          data.message ||
            "If that email belongs to an authorized administrator, a recovery link has been sent."
        );
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] flex items-center justify-center px-5 py-16 editorial-paper">
      <div className="w-full max-w-md space-y-7">
        <div className="text-center space-y-2">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#A66B4B]">
            Password Recovery
          </p>
          <h1 className="font-serif text-3xl text-[#20201E]">
            Reset Administrator Password
          </h1>
          <p className="text-sm text-[#77736D]">
            Enter your authorized administrator email to receive a secure reset link.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#EFEBE3]/75 border border-[#20201E]/12 p-8 space-y-5"
        >
          <div>
            <label htmlFor="recovery-email" className="editorial-label">
              Administrator Email
            </label>
            <input
              id="recovery-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="editorial-input"
            />
          </div>

          {message && (
            <p
              role="status"
              className={`text-xs p-3 border ${
                status === "error"
                  ? "text-[#7A1E1F] bg-[#9E2A2B]/10 border-[#9E2A2B]/25"
                  : "text-[#3F5347] bg-[#5C6F63]/10 border-[#5C6F63]/25"
              }`}
            >
              {status === "sent" && (
                <MailCheck className="inline w-3.5 h-3.5 mr-1.5" />
              )}
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={status === "sending"}
            className="w-full bg-[#20201E] text-[#F8F6F1] py-3.5 text-xs uppercase tracking-[0.18em] hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
          >
            {status === "sending" ? "Sending..." : "Send Recovery Link"}
          </button>
        </form>

        <div className="text-center">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#77736D] hover:text-[#20201E]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
