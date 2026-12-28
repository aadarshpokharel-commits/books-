import type { Metadata } from "next";
import { getPublicStoreData } from "@/lib/db";
import { ContactClient } from "@/components/contact/ContactClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch for book orders, press, rights, and reader correspondence.",
};

export default async function ContactPage() {
  const { siteSettings } = await getPublicStoreData();
  return (
    <div className="bg-[#F8F6F1] min-h-screen py-14 sm:py-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <header className="max-w-2xl mb-14">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-3">
            Correspondence
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#20201E] tracking-tight">
            Write to the Desk
          </h1>
        </header>
        <ContactClient
          contactEmail={siteSettings.contactEmail}
          location={siteSettings.location}
          brandName={siteSettings.brandName}
        />
      </div>
    </div>
  );
}
