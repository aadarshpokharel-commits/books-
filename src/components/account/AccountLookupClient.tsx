"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, PackageCheck } from "lucide-react";

export function AccountLookupClient() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders?orderNumber=${encodeURIComponent(
          orderNumber.trim()
        )}&email=${encodeURIComponent(email.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order not found.");
        setLoading(false);
        return;
      }
      router.push(
        `/orders/${encodeURIComponent(data.order.orderNumber)}?email=${encodeURIComponent(
          data.order.customerEmail
        )}`
      );
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <form
        onSubmit={handleLookup}
        className="lg:col-span-7 bg-[#EFEBE3]/70 border border-[#20201E]/12 p-8 sm:p-10 space-y-5"
      >
        <div className="flex items-center gap-2.5 text-[#A66B4B]">
          <Search className="w-4 h-4" />
          <span className="text-[11px] uppercase tracking-[0.2em]">
            Reader Orders &amp; Ebooks
          </span>
        </div>
        <h2 className="font-serif text-3xl text-[#20201E]">
          Track an Order or Download an Edition
        </h2>
        <p className="text-sm text-[#5C5852] leading-relaxed">
          Enter the order number and email address used at checkout to check
          shipping progress, payment status, or access verified digital downloads.
        </p>

        <div>
          <label htmlFor="lookup-order" className="editorial-label">
            Order Number *
          </label>
          <input
            id="lookup-order"
            type="text"
            required
            placeholder="AE-2026-12345"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="editorial-input font-mono"
          />
        </div>
        <div>
          <label htmlFor="lookup-email" className="editorial-label">
            Email Address *
          </label>
          <input
            id="lookup-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
          disabled={loading}
          className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-7 py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
        >
          {loading ? "Looking up..." : "Find Order"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <aside className="lg:col-span-5 border border-[#20201E]/12 bg-white p-8 space-y-4">
        <div className="flex items-center gap-2 text-[#20201E]">
          <PackageCheck className="w-4 h-4 text-[#A66B4B]" />
          <h2 className="font-serif text-2xl">Digital Library &amp; Support</h2>
        </div>
        <p className="text-sm text-[#5C5852] leading-relaxed">
          Digital editions unlock protected download links automatically after
          payment verification. Links remain available inside your order record
          for up to 30 days.
        </p>
        <p className="text-xs text-[#77736D] leading-relaxed">
          Need help locating an order or resetting a download limit? Contact our
          editorial desk via the Contact page with your order number.
        </p>
      </aside>
    </div>
  );
}
