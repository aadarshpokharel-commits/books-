import Link from "next/link";
import { getPublicStoreData } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const { siteSettings } = await getPublicStoreData();
  return (
    <div className="bg-[#F8F6F1] py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-5 sm:px-8 space-y-6 text-[#35332F] leading-relaxed">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B]">
          Legal
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#20201E]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#77736D]">
          Last updated: December 2026 · {siteSettings.brandName}
        </p>
        <p>
          We collect only the personal details required to fulfill book orders,
          deliver digital downloads, answer correspondence, and send newsletter
          updates when you explicitly opt in.
        </p>
        <p>
          We never sell, rent, or trade reader information with third-party data
          brokers. Order records and contact messages are restricted to
          authorized store administrators and encrypted in transit.
        </p>
        <p>
          To request access to or deletion of your data, write to{" "}
          <a
            href={`mailto:${siteSettings.contactEmail}`}
            className="text-[#A66B4B] underline"
          >
            {siteSettings.contactEmail}
          </a>
          .
        </p>
        <Link href="/books" className="inline-block pt-4 text-xs uppercase tracking-[0.16em] text-[#20201E] underline">
          Return to Bookstore
        </Link>
      </div>
    </div>
  );
}
