"use client";

import React, { useMemo, useState } from "react";
import {
  TrendingUp,
  Download,
  ShoppingBag,
  BookOpen,
  Clock,
  Receipt,
  CheckCircle2,
  Package,
} from "lucide-react";
import { Book, Genre, Order } from "@/types/store";
import { formatCurrency, formatDate } from "@/lib/format";

type RangeId = "7d" | "30d" | "90d" | "all";

interface SalesAnalyticsProps {
  orders: Order[];
  books: Book[];
  genres: Genre[];
  currency: string;
  currencySymbol: string;
}

const FORMAT_COLORS: Record<string, string> = {
  paperback: "#A66B4B",
  hardcover: "#20201E",
  ebook: "#B59A72",
  audiobook: "#6B7280",
};

export function SalesAnalytics({
  orders,
  books,
  genres,
  currency,
  currencySymbol,
}: SalesAnalyticsProps) {
  const [range, setRange] = useState<RangeId>("30d");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const filteredOrders = useMemo(() => {
    if (range === "all") return orders;
    const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return orders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  }, [orders, range]);

  const metrics = useMemo(() => {
    const paidOrders = filteredOrders.filter((o) => o.paymentStatus === "paid");
    const pendingOrders = filteredOrders.filter(
      (o) =>
        o.paymentStatus === "pending" ||
        o.paymentStatus === "awaiting_verification"
    );
    const nonCancelled = filteredOrders.filter(
      (o) => o.fulfillmentStatus !== "cancelled"
    );

    const verifiedRevenue = paidOrders.reduce((s, o) => s + o.total, 0);
    const pendingRevenue = pendingOrders.reduce((s, o) => s + o.total, 0);
    const unitsSold = paidOrders.reduce(
      (s, o) => s + o.items.reduce((is, i) => is + i.quantity, 0),
      0
    );
    const allUnitsReserved = nonCancelled.reduce(
      (s, o) => s + o.items.reduce((is, i) => is + i.quantity, 0),
      0
    );
    const avgOrderValue =
      paidOrders.length > 0 ? Math.round(verifiedRevenue / paidOrders.length) : 0;

    return {
      verifiedRevenue,
      pendingRevenue,
      paidCount: paidOrders.length,
      pendingCount: pendingOrders.length,
      totalCount: filteredOrders.length,
      unitsSold,
      allUnitsReserved,
      avgOrderValue,
    };
  }, [filteredOrders]);

  // Daily / Bucketed Revenue Series for the SVG Chart
  const chartSeries = useMemo(() => {
    const buckets: { label: string; revenue: number; orders: number; key: string }[] = [];
    const now = new Date();
    const bucketCount = range === "7d" ? 7 : range === "30d" ? 10 : 8;
    const daysSpan =
      range === "7d"
        ? 7
        : range === "30d"
        ? 30
        : range === "90d"
        ? 90
        : Math.max(
            30,
            filteredOrders.length > 0
              ? Math.ceil(
                  (Date.now() -
                    Math.min(
                      ...filteredOrders.map((o) => new Date(o.createdAt).getTime())
                    )) /
                    (24 * 60 * 60 * 1000)
                ) + 1
              : 30
          );

    const stepMs = (daysSpan * 24 * 60 * 60 * 1000) / bucketCount;
    const startMs = now.getTime() - daysSpan * 24 * 60 * 60 * 1000;

    for (let i = 0; i < bucketCount; i++) {
      const bStart = startMs + i * stepMs;
      const bEnd = bStart + stepMs;
      const d = new Date(bEnd);
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const inBucket = filteredOrders.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= bStart && t < bEnd + (i === bucketCount - 1 ? 1000 * 60 : 0);
      });
      const revenue = inBucket
        .filter((o) => o.paymentStatus === "paid")
        .reduce((s, o) => s + o.total, 0);
      buckets.push({
        key: `${i}-${label}`,
        label,
        revenue,
        orders: inBucket.length,
      });
    }
    return buckets;
  }, [filteredOrders, range]);

  const maxBucketRevenue = Math.max(
    100,
    ...chartSeries.map((b) => b.revenue)
  );

  // Top-selling books (based on paid + active orders, labeled clearly)
  const bookBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { title: string; units: number; revenue: number; paidUnits: number }
    >();
    for (const order of filteredOrders) {
      if (order.fulfillmentStatus === "cancelled") continue;
      const isPaid = order.paymentStatus === "paid";
      for (const item of order.items) {
        const prev = map.get(item.bookId) || {
          title: item.bookTitle,
          units: 0,
          revenue: 0,
          paidUnits: 0,
        };
        prev.units += item.quantity;
        if (isPaid) {
          prev.revenue += item.lineTotal;
          prev.paidUnits += item.quantity;
        }
        map.set(item.bookId, prev);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.revenue - a.revenue || b.units - a.units
    );
  }, [filteredOrders]);

  // Sales by format
  const formatBreakdown = useMemo(() => {
    const map = new Map<string, { label: string; units: number; revenue: number }>();
    for (const order of filteredOrders) {
      if (order.fulfillmentStatus === "cancelled") continue;
      const isPaid = order.paymentStatus === "paid";
      for (const item of order.items) {
        const prev = map.get(item.formatType) || {
          label:
            item.formatType.charAt(0).toUpperCase() + item.formatType.slice(1),
          units: 0,
          revenue: 0,
        };
        prev.units += item.quantity;
        if (isPaid) prev.revenue += item.lineTotal;
        map.set(item.formatType, prev);
      }
    }
    return Array.from(map.entries()).map(([type, val]) => ({ type, ...val }));
  }, [filteredOrders]);

  // Sales by genre
  const genreBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; units: number; revenue: number }>();
    for (const order of filteredOrders) {
      if (order.fulfillmentStatus === "cancelled") continue;
      const isPaid = order.paymentStatus === "paid";
      for (const item of order.items) {
        const book = books.find((b) => b.id === item.bookId);
        const genreName =
          genres.find((g) => g.id === book?.genreId)?.name || "Uncategorized";
        const prev = map.get(genreName) || {
          name: genreName,
          units: 0,
          revenue: 0,
        };
        prev.units += item.quantity;
        if (isPaid) prev.revenue += item.lineTotal;
        map.set(genreName, prev);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.revenue - a.revenue || b.units - a.units
    );
  }, [filteredOrders, books, genres]);

  const pipelineCounts = useMemo(() => {
    return {
      awaiting: filteredOrders.filter(
        (o) =>
          o.paymentStatus === "awaiting_verification" ||
          o.paymentStatus === "pending"
      ).length,
      paid: filteredOrders.filter((o) => o.paymentStatus === "paid").length,
      shipped: filteredOrders.filter((o) => o.fulfillmentStatus === "shipped")
        .length,
      delivered: filteredOrders.filter(
        (o) => o.fulfillmentStatus === "delivered"
      ).length,
    };
  }, [filteredOrders]);

  const exportCsv = () => {
    const headers = [
      "Order Number",
      "Date",
      "Customer Name",
      "Email",
      "Payment Method",
      "Payment Status",
      "Fulfillment Status",
      "Items",
      "Subtotal",
      "Shipping",
      "Total",
      "Currency",
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      formatDate(o.createdAt),
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerEmail,
      o.paymentMethod,
      o.paymentStatus,
      o.fulfillmentStatus,
      `"${o.items.map((i) => `${i.quantity}x ${i.bookTitle} (${i.formatLabel})`).join("; ").replace(/"/g, '""')}"`,
      (o.subtotal / 100).toFixed(2),
      (o.shippingFee / 100).toFixed(2),
      (o.total / 100).toFixed(2),
      o.currency,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `authors-edition-sales-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalFormatUnits = formatBreakdown.reduce((s, f) => s + f.units, 0);
  const maxBookUnits = Math.max(1, ...bookBreakdown.map((b) => b.units));

  return (
    <div className="space-y-8">
      {/* Header & Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#20201E]/10 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-1.5">
            Private Author Ledger
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#20201E]">
            Sales Tracking &amp; Revenue
          </h2>
          <p className="text-sm text-[#77736D] mt-1">
            Live metrics calculated directly from verified and pending store orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#20201E]/15 bg-[#EFEBE3]/70 p-0.5">
            {(
              [
                ["7d", "7D"],
                ["30d", "30D"],
                ["90d", "90D"],
                ["all", "All"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRange(id)}
                className={`px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] transition-colors ${
                  range === id
                    ? "bg-[#20201E] text-[#F8F6F1]"
                    : "text-[#5C5852] hover:text-[#20201E]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={filteredOrders.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 border border-[#20201E]/20 bg-white px-4 py-2 text-xs uppercase tracking-[0.14em] hover:bg-[#EFEBE3] transition-colors disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#20201E] text-[#F8F6F1] p-6 space-y-2">
          <div className="flex items-center justify-between text-[#B59A72]">
            <span className="text-[10px] uppercase tracking-[0.2em]">
              Verified Revenue
            </span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <p className="font-serif text-3xl sm:text-4xl tabular-nums">
            {formatCurrency(metrics.verifiedRevenue, currencySymbol, currency)}
          </p>
          <p className="text-xs text-[#C8C3BA]">
            {metrics.paidCount} paid {metrics.paidCount === 1 ? "order" : "orders"}
          </p>
        </div>

        <div className="bg-white border border-[#20201E]/10 p-6 space-y-2">
          <div className="flex items-center justify-between text-[#A66B4B]">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#77736D]">
              Awaiting Verification
            </span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="font-serif text-3xl sm:text-4xl text-[#20201E] tabular-nums">
            {formatCurrency(metrics.pendingRevenue, currencySymbol, currency)}
          </p>
          <p className="text-xs text-[#77736D]">
            {metrics.pendingCount} pending confirmation
          </p>
        </div>

        <div className="bg-white border border-[#20201E]/10 p-6 space-y-2">
          <div className="flex items-center justify-between text-[#A66B4B]">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#77736D]">
              Copies Sold (Paid)
            </span>
            <BookOpen className="w-4 h-4" />
          </div>
          <p className="font-serif text-3xl sm:text-4xl text-[#20201E] tabular-nums">
            {metrics.unitsSold}
          </p>
          <p className="text-xs text-[#77736D]">
            {metrics.allUnitsReserved} total units ordered
          </p>
        </div>

        <div className="bg-white border border-[#20201E]/10 p-6 space-y-2">
          <div className="flex items-center justify-between text-[#A66B4B]">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#77736D]">
              Avg. Order Value
            </span>
            <Receipt className="w-4 h-4" />
          </div>
          <p className="font-serif text-3xl sm:text-4xl text-[#20201E] tabular-nums">
            {formatCurrency(metrics.avgOrderValue, currencySymbol, currency)}
          </p>
          <p className="text-xs text-[#77736D]">
            Across {metrics.totalCount} total {metrics.totalCount === 1 ? "order" : "orders"}
          </p>
        </div>
      </div>

      {/* Order Pipeline */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Pending Payment", value: pipelineCounts.awaiting, icon: Clock, tone: "#B59A72" },
          { label: "Paid & Verified", value: pipelineCounts.paid, icon: CheckCircle2, tone: "#5C6F63" },
          { label: "Shipped", value: pipelineCounts.shipped, icon: Package, tone: "#A66B4B" },
          { label: "Delivered", value: pipelineCounts.delivered, icon: ShoppingBag, tone: "#20201E" },
        ].map((stage) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.label}
              className="bg-[#EFEBE3]/70 border border-[#20201E]/10 px-4 py-3.5 flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="w-4 h-4" style={{ color: stage.tone }} />
                <span className="text-xs text-[#4F4C46]">{stage.label}</span>
              </div>
              <span className="font-serif text-xl text-[#20201E] tabular-nums">
                {stage.value}
              </span>
            </div>
          );
        })}
      </div>

      {/* Revenue Over Time Chart */}
      <section className="bg-white border border-[#20201E]/10 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-serif text-2xl text-[#20201E]">
              Verified Revenue Trend
            </h3>
            <p className="text-xs text-[#77736D]">
              Paid order revenue grouped across the selected period.
            </p>
          </div>
          {hoveredBarIdx !== null && chartSeries[hoveredBarIdx] && (
            <p className="text-xs text-[#20201E] bg-[#EFEBE3] px-3 py-1.5 tabular-nums">
              <strong>{chartSeries[hoveredBarIdx].label}:</strong>{" "}
              {formatCurrency(
                chartSeries[hoveredBarIdx].revenue,
                currencySymbol,
                currency
              )}{" "}
              · {chartSeries[hoveredBarIdx].orders} order(s)
            </p>
          )}
        </div>

        <div className="relative h-56 flex items-end gap-2 sm:gap-4 pt-6 pb-8 border-b border-[#20201E]/12">
          {/* Subtle gridlines */}
          <div className="pointer-events-none absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between">
            {[1, 0.5, 0].map((frac) => (
              <div
                key={frac}
                className="w-full border-t border-dashed border-[#20201E]/10"
              />
            ))}
          </div>

          {chartSeries.map((bucket, idx) => {
            const pct =
              bucket.revenue > 0
                ? Math.max(8, Math.round((bucket.revenue / maxBucketRevenue) * 100))
                : 2;
            const isHovered = hoveredBarIdx === idx;
            return (
              <div
                key={bucket.key}
                className="relative z-10 flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
                onMouseEnter={() => setHoveredBarIdx(idx)}
                onMouseLeave={() => setHoveredBarIdx(null)}
              >
                <div
                  className="w-full max-w-[44px] transition-all duration-300 rounded-t-[2px]"
                  style={{
                    height: `${pct}%`,
                    backgroundColor:
                      bucket.revenue === 0
                        ? "#E6E0D6"
                        : isHovered
                        ? "#20201E"
                        : "#A66B4B",
                  }}
                />
                <span className="absolute -bottom-6 text-[10px] text-[#77736D] whitespace-nowrap">
                  {bucket.label}
                </span>
              </div>
            );
          })}
        </div>

        {metrics.totalCount === 0 && (
          <p className="text-xs text-[#77736D] text-center">
            No orders recorded in this period yet. Real sales figures plot automatically as readers place orders.
          </p>
        )}
      </section>

      {/* Bottom Breakdowns: Top Books + Format + Genre */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Books */}
        <section className="lg:col-span-6 bg-white border border-[#20201E]/10 p-6 sm:p-7 space-y-5">
          <div>
            <h3 className="font-serif text-2xl text-[#20201E]">
              Performance by Book
            </h3>
            <p className="text-xs text-[#77736D]">
              Verified revenue and total units ordered per title.
            </p>
          </div>
          {bookBreakdown.length === 0 ? (
            <p className="text-sm text-[#77736D] py-8 text-center bg-[#F8F6F1] border border-[#20201E]/8">
              Sales rankings appear here once orders are placed.
            </p>
          ) : (
            <ul className="space-y-4">
              {bookBreakdown.map((item) => (
                <li key={item.title} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-serif text-lg text-[#20201E] truncate">
                      {item.title}
                    </span>
                    <span className="text-xs text-[#5C5852] shrink-0 tabular-nums">
                      {item.units} units ·{" "}
                      <strong className="text-[#20201E]">
                        {formatCurrency(item.revenue, currencySymbol, currency)}
                      </strong>
                    </span>
                  </div>
                  <div className="h-2 bg-[#EFEBE3] overflow-hidden">
                    <div
                      className="h-full bg-[#A66B4B] transition-all duration-500"
                      style={{
                        width: `${Math.max(
                          6,
                          Math.round((item.units / maxBookUnits) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Format & Genre Split */}
        <div className="lg:col-span-6 space-y-6">
          <section className="bg-white border border-[#20201E]/10 p-6 sm:p-7 space-y-4">
            <h3 className="font-serif text-2xl text-[#20201E]">
              Sales by Format
            </h3>
            {formatBreakdown.length === 0 ? (
              <p className="text-xs text-[#77736D]">
                No format distribution yet.
              </p>
            ) : (
              <>
                <div className="flex h-3.5 w-full overflow-hidden bg-[#EFEBE3]">
                  {formatBreakdown.map((f) => (
                    <div
                      key={f.type}
                      style={{
                        width: `${(f.units / Math.max(1, totalFormatUnits)) * 100}%`,
                        backgroundColor: FORMAT_COLORS[f.type] || "#77736D",
                      }}
                      title={`${f.label}: ${f.units} units`}
                    />
                  ))}
                </div>
                <ul className="grid grid-cols-2 gap-3 text-xs">
                  {formatBreakdown.map((f) => (
                    <li
                      key={f.type}
                      className="flex items-center justify-between border border-[#20201E]/8 px-3 py-2"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: FORMAT_COLORS[f.type] || "#77736D",
                          }}
                        />
                        {f.label}
                      </span>
                      <span className="tabular-nums text-[#5C5852]">
                        {f.units} ({formatCurrency(f.revenue, currencySymbol, currency)})
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="bg-white border border-[#20201E]/10 p-6 sm:p-7 space-y-4">
            <h3 className="font-serif text-2xl text-[#20201E]">
              Sales by Genre
            </h3>
            {genreBreakdown.length === 0 ? (
              <p className="text-xs text-[#77736D]">
                Genre performance populates automatically from orders.
              </p>
            ) : (
              <ul className="divide-y divide-[#20201E]/8 text-sm">
                {genreBreakdown.map((g) => (
                  <li
                    key={g.name}
                    className="py-2.5 flex items-center justify-between"
                  >
                    <span className="text-[#20201E]">{g.name}</span>
                    <span className="text-xs text-[#5C5852] tabular-nums">
                      {g.units} units ·{" "}
                      <strong className="text-[#20201E]">
                        {formatCurrency(g.revenue, currencySymbol, currency)}
                      </strong>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
