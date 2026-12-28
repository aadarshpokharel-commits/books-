import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import { getPublicStoreData } from "@/lib/db";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CartDrawer } from "@/components/cart/CartDrawer";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#F8F6F1",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { siteSettings } = await getPublicStoreData();
  const rawUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  let metadataBase: URL;
  try {
    metadataBase = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
  } catch {
    metadataBase = new URL("http://localhost:3000");
  }
  return {
    metadataBase,
    title: {
      default: `${siteSettings.brandName} — ${siteSettings.brandTagline}`,
      template: `%s | ${siteSettings.brandName}`,
    },
    description: siteSettings.hero.description,
    openGraph: {
      type: "website",
      siteName: siteSettings.brandName,
      title: `${siteSettings.brandName} — ${siteSettings.brandTagline}`,
      description: siteSettings.hero.description,
      images: siteSettings.authorPortraitUrl
        ? [{ url: siteSettings.authorPortraitUrl, alt: siteSettings.authorName }]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: siteSettings.brandName,
      description: siteSettings.hero.description,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { books, genres, siteSettings } = await getPublicStoreData();

  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#20201E] selection:bg-[#A66B4B]/20 selection:text-[#20201E]">
        <MotionProvider>
          <StoreProvider
            initialCurrency={siteSettings.currency}
            initialCurrencySymbol={siteSettings.currencySymbol}
          >
            <a
              href="#main-content"
              className="visually-hidden fixed top-4 left-4 z-[100] bg-[#20201E] text-[#F8F6F1] px-4 py-2.5 text-sm font-medium rounded-sm"
            >
              Skip to main content
            </a>
            <SiteHeader
              siteSettings={siteSettings}
              books={books}
              genres={genres}
            />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter siteSettings={siteSettings} genres={genres} />
            <CartDrawer
              currency={siteSettings.currency}
              currencySymbol={siteSettings.currencySymbol}
            />
          </StoreProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
