import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Download, Package } from "lucide-react";
import { findOrderByIdOrNumber, getPublicStoreData } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ email?: string }>;
}) {
  const { id } = await params;
  const { email } = await searchParams;
  const { siteSettings } = await getPublicStoreData();

  if (!email) {
    return (
      <div className="bg-[#F8F6F1] min-h-[65vh] flex items-center justify-center px-5 py-20">
        <div className="max-w-md text-center space-y-4">
          <h1 className="font-serif text-3xl text-[#20201E]">
            Verify Order Email
          </h1>
          <p className="text-sm text-[#5C5852]">
            For customer privacy, look up your order using both your order
            number and email address on the Account page.
          </p>
          <Link
            href="/account"
            className="inline-block bg-[#20201E] text-[#F8F6F1] px-6 py-3 text-xs uppercase tracking-[0.16em]"
          >
            Go to Order Lookup
          </Link>
        </div>
      </div>
    );
  }

  const order = await findOrderByIdOrNumber(id, email);
  if (!order) notFound();

  const isPaid = order.paymentStatus === "paid";

  return (
    <div className="bg-[#F8F6F1] py-14 sm:py-20 min-h-screen">
      <div className="mx-auto max-w-3xl px-5 sm:px-8 space-y-10">
        <header className="border-b border-[#20201E]/12 pb-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#A66B4B]">
            {isPaid ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Clock className="w-4 h-4" />
            )}
            <span>{isPaid ? "Payment Verified" : "Order Recorded — Awaiting Payment Verification"}</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#20201E]">
            Thank you, {order.customerName.split(" ")[0]}.
          </h1>
          <p className="text-sm text-[#5C5852]">
            Order Number:{" "}
            <strong className="text-[#20201E] font-mono">
              {order.orderNumber}
            </strong>{" "}
            · Placed on {formatDate(order.createdAt)}
          </p>
        </header>

        {/* Honest payment verification notice */}
        {!isPaid && (
          <div className="bg-[#EFEBE3] border-l-2 border-[#B59A72] p-6 space-y-2 text-sm text-[#35332F]">
            <p className="font-medium text-[#20201E]">
              Payment Status: {order.paymentStatus.replace("_", " ").toUpperCase()}
            </p>
            <p className="leading-relaxed">
              Your order has been reserved in our system—no card has been
              charged automatically. Please reference{" "}
              <strong>{order.orderNumber}</strong> when completing your{" "}
              {order.paymentMethod.replace("_", " ")}. Physical shipments and
              digital download tokens unlock once the publisher verifies payment.
            </p>
          </div>
        )}

        {/* Items */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl text-[#20201E]">Items Ordered</h2>
          <ul className="divide-y divide-[#20201E]/10 border-y border-[#20201E]/10">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="py-4 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-serif text-lg text-[#20201E]">
                    {item.bookTitle}
                  </p>
                  <p className="text-xs text-[#77736D]">
                    {item.formatLabel} × {item.quantity}
                    {item.isDigital && " · Digital Edition"}
                  </p>
                </div>
                <span className="font-medium tabular-nums">
                  {formatCurrency(
                    item.lineTotal,
                    siteSettings.currencySymbol,
                    order.currency
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-1.5 text-sm pt-2">
            <div className="flex justify-between text-[#5C5852]">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatCurrency(
                  order.subtotal,
                  siteSettings.currencySymbol,
                  order.currency
                )}
              </span>
            </div>
            <div className="flex justify-between text-[#5C5852]">
              <span>Shipping ({order.shippingMethodLabel})</span>
              <span className="tabular-nums">
                {formatCurrency(
                  order.shippingFee,
                  siteSettings.currencySymbol,
                  order.currency
                )}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#20201E]/12 text-[#20201E]">
              <span className="font-medium">Total</span>
              <span className="font-serif text-2xl tabular-nums">
                {formatCurrency(
                  order.total,
                  siteSettings.currencySymbol,
                  order.currency
                )}
              </span>
            </div>
          </div>
        </section>

        {/* Secure Digital Downloads */}
        {order.digitalDownloads.length > 0 && (
          <section className="bg-[#EFEBE3] border border-[#20201E]/12 p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#20201E] flex items-center gap-2">
              <Download className="w-5 h-5 text-[#A66B4B]" />
              Your Digital Downloads
            </h2>
            <ul className="space-y-3">
              {order.digitalDownloads.map((dl) => (
                <li
                  key={dl.id}
                  className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 border border-[#20201E]/10"
                >
                  <div>
                    <p className="font-medium text-sm text-[#20201E]">
                      {dl.bookTitle || "Digital Edition"}
                    </p>
                    <p className="text-xs text-[#77736D]">
                      {dl.downloadCount} / {dl.maxDownloads} downloads used ·
                      Expires {formatDate(dl.expiresAt)}
                    </p>
                  </div>
                  <a
                    href={`/api/downloads/${dl.token}`}
                    className="inline-flex items-center gap-1.5 bg-[#20201E] text-[#F8F6F1] px-4 py-2 text-xs uppercase tracking-[0.14em] hover:bg-[#A66B4B] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download File
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Fulfillment / Tracking */}
        {order.shippingAddress && (
          <section className="border border-[#20201E]/10 bg-white p-6 space-y-2 text-sm">
            <h2 className="font-serif text-xl text-[#20201E] flex items-center gap-2 mb-3">
              <Package className="w-4 h-4 text-[#A66B4B]" />
              Shipping &amp; Fulfillment
            </h2>
            <p className="text-[#5C5852]">
              Status:{" "}
              <strong className="text-[#20201E] uppercase text-xs tracking-wide">
                {order.fulfillmentStatus}
              </strong>
            </p>
            <p className="text-[#5C5852]">
              {order.shippingAddress.addressLine1}
              {order.shippingAddress.addressLine2
                ? `, ${order.shippingAddress.addressLine2}`
                : ""}
              , {order.shippingAddress.city}{" "}
              {order.shippingAddress.postalCode},{" "}
              {order.shippingAddress.country}
            </p>
            {order.trackingNumber && (
              <p className="text-[#20201E] pt-1">
                Tracking Number:{" "}
                <strong className="font-mono">{order.trackingNumber}</strong>
              </p>
            )}
          </section>
        )}

        <div className="flex flex-wrap gap-4 pt-2">
          <Link
            href="/books"
            className="bg-[#20201E] text-[#F8F6F1] px-7 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors"
          >
            Continue Exploring
          </Link>
          <Link
            href="/account"
            className="border border-[#20201E]/25 px-7 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#EFEBE3] transition-colors"
          >
            Order Lookup
          </Link>
        </div>
      </div>
    </div>
  );
}
