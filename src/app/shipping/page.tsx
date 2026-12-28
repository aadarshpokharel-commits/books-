import Link from "next/link";
import { getPublicStoreData } from "@/lib/db";
import { formatCurrency } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ShippingPage() {
  const { siteSettings } = await getPublicStoreData();
  return (
    <div className="bg-[#F8F6F1] py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-5 sm:px-8 space-y-6 text-[#35332F] leading-relaxed">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B]">
          Fulfillment
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#20201E]">
          Shipping &amp; Returns
        </h1>
        <p>
          Physical books are packed in protective archival mailers and typically
          dispatched within two business days after payment verification.
        </p>
        <div className="border border-[#20201E]/12 bg-[#EFEBE3]/60 divide-y divide-[#20201E]/10 my-6">
          {siteSettings.shippingMethods.map((m) => (
            <div key={m.id} className="p-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-serif text-xl text-[#20201E]">{m.label}</p>
                <p className="text-xs text-[#77736D] mt-0.5">
                  {m.estimatedDays} · {m.description}
                </p>
              </div>
              <span className="font-medium tabular-nums text-[#20201E]">
                {formatCurrency(
                  m.fee,
                  siteSettings.currencySymbol,
                  siteSettings.currency
                )}
              </span>
            </div>
          ))}
        </div>
        <p>
          If a physical copy arrives damaged in transit, email{" "}
          <a
            href={`mailto:${siteSettings.contactEmail}`}
            className="text-[#A66B4B] underline"
          >
            {siteSettings.contactEmail}
          </a>{" "}
          within 14 days with your order number and a photograph for a replacement.
          Because digital editions unlock downloadable files immediately after
          verified payment, ebook purchases are generally non-refundable.
        </p>
        <Link href="/account" className="inline-block pt-4 text-xs uppercase tracking-[0.16em] text-[#20201E] underline">
          Look Up an Order
        </Link>
      </div>
    </div>
  );
}
