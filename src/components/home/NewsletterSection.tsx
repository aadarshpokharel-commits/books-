"use client";

import React, { useState } from "react";
import { ArrowRight, Check } from "lucide-react";

export function NewsletterSection({
  heading,
  description,
}: {
  heading: string;
  description: string;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Please enter a valid email address.");
      } else {
        setStatus("success");
        setMessage(
          data.message || "You are now subscribed to letters from Author's Edition."
        );
        setEmail("");
      }
    } catch {
      setStatus("error");
      setMessage("Unable to subscribe right now. Please try again.");
    }
  };

  return (
    <section className="bg-[#EFEBE3] border-t border-[#20201E]/8 py-20 sm:py-28">
      <div className="mx-auto max-w-2xl px-5 sm:px-8 text-center">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-4">
          Letters &amp; Releases
        </p>
        <h2 className="font-serif text-4xl sm:text-5xl text-[#20201E] tracking-tight">
          {heading}
        </h2>
        <p className="mt-4 text-base text-[#5C5852] leading-relaxed max-w-lg mx-auto">
          {description}
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-9 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
        >
          <label htmlFor="home-newsletter-email" className="visually-hidden">
            Email address
          </label>
          <input
            id="home-newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            autoComplete="email"
            className="flex-1 bg-[#F8F6F1] border border-[#20201E]/20 px-4 py-3.5 text-sm text-[#20201E] placeholder:text-[#77736D] focus:border-[#A66B4B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="inline-flex items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] px-7 py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors disabled:opacity-60"
          >
            {status === "success" ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                Subscribed
              </>
            ) : (
              <>
                Subscribe
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        {message && (
          <p
            role="status"
            aria-live="polite"
            className={`mt-4 text-sm ${
              status === "error" ? "text-[#9E2A2B]" : "text-[#4F4C46]"
            }`}
          >
            {message}
          </p>
        )}

        <p className="mt-5 text-[11px] text-[#77736D] tracking-wide">
          No noise or spam. Unsubscribe at any time.
        </p>
      </div>
    </section>
  );
}
