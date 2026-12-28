import type { Metadata } from "next";
import { getCustomerSession } from "@/lib/customer-auth";
import { getPublicStoreData, getStoreSnapshot } from "@/lib/db";
import { AccountLookupClient } from "@/components/account/AccountLookupClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reader Account & Orders",
};

export default async function AccountPage() {
  const [customer, { siteSettings }] = await Promise.all([
    getCustomerSession(),
    getPublicStoreData(),
  ]);

  let orders: Awaited<ReturnType<typeof getStoreSnapshot>>["orders"] = [];
  if (customer) {
    const snap = await getStoreSnapshot();
    orders = snap.orders.filter(
      (o) => o.customerEmail.toLowerCase() === customer.email.toLowerCase()
    );
  }

  return (
    <div className="bg-[#F8F6F1] min-h-screen py-14 sm:py-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <header className="mb-12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-2">
            Reader Hub
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#20201E]">
            Account &amp; Orders
          </h1>
        </header>
        <AccountLookupClient
          initialCustomer={customer}
          initialOrders={orders}
          currency={siteSettings.currency}
          currencySymbol={siteSettings.currencySymbol}
        />
      </div>
    </div>
  );
}
