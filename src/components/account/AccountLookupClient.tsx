"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Download,
  LogOut,
  Mail,
  PackageCheck,
  ShoppingBag,
} from "lucide-react";
import { Order } from "@/types/store";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  AuthenticatedCustomer,
  CustomerAuthForm,
} from "@/components/account/CustomerAuthForm";

export function AccountLookupClient({
  initialCustomer,
  initialOrders,
  currency,
  currencySymbol,
}: {
  initialCustomer: AuthenticatedCustomer | null;
  initialOrders: Order[];
  currency: string;
  currencySymbol: string;
}) {
  const router = useRouter();
  const [customer, setCustomer] = useState<AuthenticatedCustomer | null>(
    initialCustomer
  );
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  const loadOrders = async () => {
    const res = await fetch("/api/customer/orders");
    if (res.ok) {
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/customer/logout", { method: "POST" });
    setCustomer(null);
    setOrders([]);
    router.refresh();
  };

  if (!customer) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7">
          <CustomerAuthForm
            heading="Reader Sign In & Sign Up"
            subtitle="Create an account or sign in with your @gmail.com address to order books, track deliveries, and download digital editions."
            onSuccess={async (loggedIn) => {
              setCustomer(loggedIn);
              await loadOrders();
              router.refresh();
            }}
          />
        </div>

        <aside className="lg:col-span-5 border border-[#20201E]/12 bg-white p-8 space-y-5">
          <div className="flex items-center gap-2 text-[#20201E]">
            <PackageCheck className="w-5 h-5 text-[#A66B4B]" />
            <h2 className="font-serif text-2xl">Direct Gmail Delivery</h2>
          </div>
          <ul className="space-y-3 text-sm text-[#5C5852] leading-relaxed">
            <li>• Only valid <strong>@gmail.com</strong> addresses are accepted.</li>
            <li>• Signing in is required before placing any book order.</li>
            <li>• Once payment is verified, digital books unlock inside your library and can be delivered directly to your Gmail.</li>
            <li>• Track physical book shipping status and courier IDs anytime.</li>
          </ul>
          <Link
            href="/books"
            className="inline-flex items-center gap-2 border border-[#20201E]/25 px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#20201E] hover:text-[#F8F6F1] transition-colors"
          >
            Browse Books
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </aside>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Signed-in Banner */}
      <div className="bg-[#EFEBE3]/80 border border-[#20201E]/12 p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#A66B4B]">
            <Mail className="w-3.5 h-3.5" />
            Signed In · Verified Gmail Format
          </p>
          <h2 className="font-serif text-3xl text-[#20201E]">
            {customer.fullName}
          </h2>
          <p className="text-sm text-[#5C5852] font-mono">{customer.email}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/books"
            className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-5 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Explore Books
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-[#20201E]/25 bg-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-[#20201E] hover:text-[#F8F6F1] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Customer Order History & Digital Library */}
      <section className="space-y-5">
        <h2 className="font-serif text-3xl text-[#20201E]">
          Your Orders &amp; Book Library ({orders.length})
        </h2>

        {orders.length === 0 ? (
          <div className="bg-white border border-[#20201E]/10 p-12 text-center space-y-4">
            <p className="font-serif text-2xl text-[#20201E]">
              You haven&apos;t ordered any books yet.
            </p>
            <p className="text-sm text-[#5C5852] max-w-md mx-auto">
              Every book you order with <strong>{customer.email}</strong> will appear here with shipping updates and digital downloads.
            </p>
            <Link
              href="/books"
              className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B]"
            >
              Browse Bookstore
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <article
                key={order.id}
                className="bg-white border border-[#20201E]/12 p-6 sm:p-7 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#20201E]/10 pb-4">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#20201E]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#77736D] mt-0.5">
                      Placed {formatDate(order.createdAt)} · Delivery Gmail:{" "}
                      {order.customerEmail}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-serif text-2xl tabular-nums text-[#20201E]">
                      {formatCurrency(order.total, currencySymbol, order.currency)}
                    </p>
                    <span className="inline-block mt-1 text-[10px] uppercase tracking-[0.14em] px-2.5 py-0.5 bg-[#EFEBE3] text-[#4F4C46]">
                      Payment: {order.paymentStatus.replace("_", " ")} ·{" "}
                      {order.fulfillmentStatus}
                    </span>
                  </div>
                </div>

                <ul className="space-y-1.5 text-sm text-[#4F4C46]">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.quantity} × <strong>{item.bookTitle}</strong> (
                      {item.formatLabel})
                    </li>
                  ))}
                </ul>

                {order.trackingNumber && (
                  <p className="text-xs text-[#20201E]">
                    Tracking Number:{" "}
                    <strong className="font-mono">{order.trackingNumber}</strong>
                  </p>
                )}

                {order.digitalDownloads.length > 0 && (
                  <div className="pt-3 border-t border-[#20201E]/10 space-y-2.5">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#A66B4B]">
                      Ready to Download
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {order.digitalDownloads.map((dl) => (
                        <a
                          key={dl.id}
                          href={`/api/downloads/${dl.token}`}
                          className="inline-flex items-center gap-2 bg-[#A66B4B] text-[#F8F6F1] px-4 py-2.5 text-xs uppercase tracking-[0.14em] hover:bg-[#20201E] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download {dl.bookTitle || "Edition"}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
