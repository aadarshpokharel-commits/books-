import Link from "next/link";
import { getPublicStoreData } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const { siteSettings } = await getPublicStoreData();
  return (
    <div className="bg-[#F8F6F1] py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-5 sm:px-8 space-y-6 text-[#35332F] leading-relaxed">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B]">
          Legal
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#20201E]">
          Terms of Service
        </h1>
        <p className="text-sm text-[#77736D]">
          Last updated: December 2026 · {siteSettings.brandName}
        </p>
        <p>
          All literary works, essays, cover compositions, and digital editions
          published on {siteSettings.brandName} are protected by copyright.
          Purchased ebooks are licensed for personal reading only and may not be
          redistributed or resold.
        </p>
        <p>
          Orders placed using offline payment methods (such as bank transfer or
          cash on delivery) remain pending until payment or delivery
          eligibility is verified on the server. Digital download tokens are
          issued strictly after verified payment status.
        </p>
        <Link href="/books" className="inline-block pt-4 text-xs uppercase tracking-[0.16em] text-[#20201E] underline">
          Return to Bookstore
        </Link>
      </div>
    </div>
  );
}
