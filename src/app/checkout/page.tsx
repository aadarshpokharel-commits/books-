import type { Metadata } from "next";
import { getPublicStoreData } from "@/lib/db";
import { getCustomerSession } from "@/lib/customer-auth";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
};

export default async function CheckoutPage() {
  const [{ siteSettings }, customer] = await Promise.all([
    getPublicStoreData(),
    getCustomerSession(),
  ]);
  return (
    <div className="bg-[#F8F6F1] min-h-screen py-14 sm:py-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <header className="mb-12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-2">
            Direct From The Publisher
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#20201E]">
            Checkout
          </h1>
        </header>
        <CheckoutClient
          shippingMethods={siteSettings.shippingMethods}
          paymentMethods={siteSettings.paymentMethods}
          currency={siteSettings.currency}
          currencySymbol={siteSettings.currencySymbol}
          initialCustomer={customer}
        />
      </div>
    </div>
  );
}
