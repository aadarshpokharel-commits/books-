"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform } from "motion/react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Star,
  Quote,
} from "lucide-react";
import { Book, Genre, JournalPost, Review, SiteSettings } from "@/types/store";
import { BookCover } from "@/components/ui/BookCover";
import { BookCard } from "@/components/books/BookCard";
import { NewsletterSection } from "@/components/home/NewsletterSection";
import {
  Reveal,
  ImageMaskReveal,
  StaggerGrid,
  StaggerItem,
} from "@/components/ui/Reveal";
import { useStore } from "@/components/providers/StoreProvider";
import { formatCurrency, formatDate, getBookPriceRange } from "@/lib/format";

interface HomepageClientProps {
  siteSettings: SiteSettings;
  books: Book[];
  genres: Genre[];
  journalPosts: JournalPost[];
  reviews: Review[];
}

export function HomepageClient({
  siteSettings,
  books,
  genres,
  journalPosts,
  reviews,
}: HomepageClientProps) {
  const router = useRouter();
  const { addToCart } = useStore();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBookY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const heroBookRotate = useTransform(scrollYProgress, [0, 1], [-1.5, 2]);

  const heroBook =
    books.find((b) => b.heroFeatured) ||
    books.find((b) => b.id === siteSettings.hero.featuredBookId) ||
    books[0];

  const featuredBook =
    books.find((b) => b.featured && b.id === siteSettings.hero.featuredBookId) ||
    books.find((b) => b.featured) ||
    books[0];

  const introPortrait =
    siteSettings.authorIntro.portraitUrl ||
    siteSettings.authorPortraitUrl;

  const featuredGenre = featuredBook
    ? genres.find((g) => g.id === featuredBook.genreId)
    : undefined;

  const homeReviews = reviews.filter((r) => r.featuredOnHome || r.status === "approved");
  const reviewTrackRef = useRef<HTMLDivElement>(null);
  const [activeReviewIdx, setActiveReviewIdx] = useState(0);

  const publishedCount =
    siteSettings.authorIntro.publishedCountOverride ?? books.length;

  const handleFeaturedBuyNow = () => {
    if (!featuredBook) return;
    const fmt =
      featuredBook.formats.find((f) => f.isAvailable && !f.isDigital && f.inventoryCount > 0) ||
      featuredBook.formats.find((f) => f.isAvailable) ||
      featuredBook.formats[0];
    if (!fmt) return;
    addToCart(
      {
        bookId: featuredBook.id,
        bookSlug: featuredBook.slug,
        title: featuredBook.title,
        author: featuredBook.author,
        coverImageUrl: featuredBook.coverImageUrl,
        coverHasTypography: featuredBook.coverHasTypography,
        spineColor: featuredBook.visualTheme?.spineColor || "#2B2927",
        accentColor: featuredBook.visualTheme?.accentColor || "#A66B4B",
        formatId: fmt.id,
        formatType: fmt.formatType,
        formatLabel: fmt.label,
        unitPrice: fmt.price,
        isDigital: fmt.isDigital,
        quantity: 1,
        maxStock: fmt.isDigital ? 1 : fmt.inventoryCount,
      },
      false
    );
    router.push("/checkout");
  };

  const scrollReviews = (dir: "prev" | "next") => {
    if (!reviewTrackRef.current) return;
    const width = reviewTrackRef.current.clientWidth;
    reviewTrackRef.current.scrollBy({
      left: dir === "next" ? width * 0.8 : -width * 0.8,
      behavior: "smooth",
    });
    setActiveReviewIdx((prev) =>
      dir === "next"
        ? Math.min(homeReviews.length - 1, prev + 1)
        : Math.max(0, prev - 1)
    );
  };

  return (
    <div className="bg-[#F8F6F1] text-[#20201E]">
      {/* SECTION 2: HERO */}
      <section
        ref={heroRef}
        className="relative overflow-hidden border-b border-[#20201E]/8 editorial-paper"
      >
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 pt-10 pb-20 sm:pt-14 sm:pb-24 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-7">
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.24em] text-[#A66B4B] font-medium"
              >
                <span className="h-px w-8 bg-[#A66B4B]" aria-hidden="true" />
                {siteSettings.hero.eyebrow}
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif text-[42px] sm:text-[56px] lg:text-[68px] leading-[1.06] tracking-[-0.02em] text-[#20201E] text-balance"
              >
                {siteSettings.hero.headlineLine1}
                <br />
                <span className="italic font-normal text-[#33322E]">
                  {siteSettings.hero.headlineLine2}
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="text-base sm:text-lg text-[#5C5852] leading-relaxed max-w-xl"
              >
                {siteSettings.hero.description}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center gap-4 pt-2"
              >
                <Link
                  href={siteSettings.hero.primaryCtaHref}
                  className="inline-flex items-center gap-2.5 bg-[#20201E] text-[#F8F6F1] px-8 py-4 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors"
                >
                  {siteSettings.hero.primaryCtaLabel}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href={siteSettings.hero.secondaryCtaHref}
                  className="inline-flex items-center gap-2 border border-[#20201E]/25 px-8 py-4 text-xs uppercase tracking-[0.18em] font-medium text-[#20201E] hover:border-[#20201E] hover:bg-[#EFEBE3] transition-colors"
                >
                  {siteSettings.hero.secondaryCtaLabel}
                </Link>
              </motion.div>
            </div>

            {/* Right: Featured Book Showcase */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              {heroBook && (
                <motion.div
                  style={{ y: heroBookY, rotate: heroBookRotate }}
                  initial={{ opacity: 0, y: 26, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.9, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="relative w-full max-w-[330px] sm:max-w-[360px]"
                >
                  {/* Soft architectural backdrop plane */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-x-6 -inset-y-6 sm:-inset-x-8 sm:-inset-y-8 bg-[#EFEBE3] -z-10"
                  />
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute -right-12 -bottom-10 w-32 h-32 border border-[#B59A72]/45 -z-20"
                  />

                  <Link
                    href={`/books/${heroBook.slug}`}
                    className="group block"
                    aria-label={`View ${heroBook.title}`}
                  >
                    <BookCover book={heroBook} size="hero" priority />
                  </Link>

                  <div className="mt-6 flex items-center justify-between text-xs text-[#77736D]">
                    <span className="uppercase tracking-[0.16em]">
                      Current Release
                    </span>
                    <Link
                      href={`/books/${heroBook.slug}`}
                      className="inline-flex items-center gap-1 text-[#20201E] hover:text-[#A66B4B] transition-colors font-medium"
                    >
                      Read Edition
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTRODUCING THE AUTHOR */}
      <section className="py-20 sm:py-28 lg:py-32">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5">
              <ImageMaskReveal className="relative">
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFEBE3]">
                  <img
                    src={introPortrait}
                    alt={`${siteSettings.authorName}, independent author and psychology student`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -bottom-5 -right-5 w-28 h-28 border border-[#A66B4B]/35 -z-10"
                />
              </ImageMaskReveal>
            </div>

            <Reveal className="lg:col-span-7 space-y-6 lg:pl-6">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B]">
                {siteSettings.authorIntro.eyebrow}
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl text-[#20201E] leading-[1.1] tracking-tight text-balance">
                {siteSettings.authorIntro.heading}
              </h2>
              <p className="text-base sm:text-lg text-[#4F4C46] leading-relaxed max-w-xl">
                {siteSettings.authorIntro.shortBio}
              </p>
              <blockquote className="border-l-2 border-[#B59A72] pl-5 py-1 font-serif italic text-lg sm:text-xl text-[#20201E]/90 max-w-xl">
                “{siteSettings.authorIntro.philosophy}”
              </blockquote>

              <div className="flex flex-wrap items-center gap-10 pt-4 border-t border-[#20201E]/10 max-w-xl">
                <div>
                  <span className="block font-serif text-3xl text-[#20201E] tabular-nums">
                    {String(publishedCount).padStart(2, "0")}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[#77736D]">
                    Published Editions
                  </span>
                </div>
                <div>
                  <span className="block font-serif text-3xl text-[#20201E] tabular-nums">
                    {String(genres.length).padStart(2, "0")}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[#77736D]">
                    Explore Shelves
                  </span>
                </div>
                <div className="sm:ml-auto">
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-medium text-[#20201E] hover:text-[#A66B4B] transition-colors nav-link-underline"
                  >
                    {siteSettings.authorIntro.ctaLabel}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* SECTION 4: FEATURED PUBLICATION */}
      {featuredBook && (
        <section className="bg-[#EFEBE3] border-y border-[#20201E]/8 py-20 sm:py-28">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            <Reveal className="flex items-end justify-between gap-4 mb-12">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-2">
                  Spotlight Edition
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl text-[#20201E] tracking-tight">
                  {siteSettings.homepageSections.featuredHeading}
                </h2>
              </div>
              <Link
                href="/books"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#5C5852] hover:text-[#20201E] transition-colors"
              >
                All Books
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </Reveal>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center bg-[#F8F6F1] p-7 sm:p-12 lg:p-16 border border-[#20201E]/8">
              <div className="lg:col-span-5 flex justify-center">
                <ImageMaskReveal className="w-full max-w-[290px] sm:max-w-[330px]">
                  <Link href={`/books/${featuredBook.slug}`} className="group block">
                    <BookCover book={featuredBook} size="lg" />
                  </Link>
                </ImageMaskReveal>
              </div>

              <Reveal className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.18em]">
                  {featuredGenre && (
                    <span className="px-3 py-1 bg-[#EFEBE3] text-[#20201E]">
                      {featuredGenre.name}
                    </span>
                  )}
                  <span className="text-[#77736D]">
                    {featuredBook.publisher}
                  </span>
                </div>

                <div>
                  <h3 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#20201E] leading-[1.12]">
                    {featuredBook.title}
                  </h3>
                  {featuredBook.subtitle && (
                    <p className="mt-2 font-serif italic text-xl text-[#77736D]">
                      {featuredBook.subtitle}
                    </p>
                  )}
                </div>

                <p className="text-base text-[#4F4C46] leading-relaxed max-w-xl">
                  {featuredBook.shortDescription}
                </p>

                <div className="pt-2 space-y-2">
                  <p className="text-2xl font-serif text-[#20201E] tabular-nums">
                    {(() => {
                      const r = getBookPriceRange(featuredBook.formats);
                      return r.min === r.max
                        ? formatCurrency(r.min, siteSettings.currencySymbol, siteSettings.currency)
                        : `${formatCurrency(r.min, siteSettings.currencySymbol, siteSettings.currency)} – ${formatCurrency(r.max, siteSettings.currencySymbol, siteSettings.currency)}`;
                    })()}
                  </p>
                  <p className="text-xs text-[#77736D]">
                    Available in:{" "}
                    {featuredBook.formats
                      .filter((f) => f.isAvailable)
                      .map((f) => f.label)
                      .join(" · ")}
                  </p>
                </div>

                <div className="flex flex-wrap gap-4 pt-3">
                  <button
                    type="button"
                    onClick={handleFeaturedBuyNow}
                    className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-8 py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors"
                  >
                    Buy Now
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <Link
                    href={`/books/${featuredBook.slug}`}
                    className="inline-flex items-center gap-2 border border-[#20201E]/25 px-8 py-3.5 text-xs uppercase tracking-[0.18em] font-medium text-[#20201E] hover:border-[#20201E] hover:bg-[#EFEBE3] transition-colors"
                  >
                    View Book
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 5: EXPLORE THE COLLECTION (ASYMMETRIC EDITORIAL GRID) */}
      <section className="py-20 sm:py-28 lg:py-32">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-xl">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-3">
                The Catalogue
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl text-[#20201E] tracking-tight">
                {siteSettings.homepageSections.collectionHeading}
              </h2>
              <p className="mt-3 text-base text-[#5C5852] leading-relaxed">
                {siteSettings.homepageSections.collectionSubheading}
              </p>
            </div>
            <Link
              href="/books"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-medium text-[#20201E] hover:text-[#A66B4B] transition-colors nav-link-underline shrink-0"
            >
              Browse Full Bookstore
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </Reveal>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-x-8 gap-y-14">
            {books.slice(0, 4).map((book, idx) => {
              const genre = genres.find((g) => g.id === book.genreId);
              // Asymmetric editorial layout: first row large (7) + medium (5), second row medium (5) + large (7)
              const colSpan =
                idx === 0
                  ? "lg:col-span-7"
                  : idx === 1
                  ? "lg:col-span-5"
                  : idx === 2
                  ? "lg:col-span-5"
                  : "lg:col-span-7";
              return (
                <StaggerItem key={book.id} className={colSpan}>
                  <BookCard
                    book={book}
                    genre={genre}
                    variant={idx === 0 || idx === 3 ? "featured" : "default"}
                  />
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* SECTION 6: EXPLORE BY GENRE */}
      <section className="border-t border-[#20201E]/8 py-20 sm:py-28 bg-[#F4F0E8]">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-2">
                Curated Shelves
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-[#20201E] tracking-tight">
                {siteSettings.homepageSections.genresHeading}
              </h2>
            </div>
            <p className="text-sm text-[#77736D] max-w-sm">
              Categories expand organically as new books and disciplines join the house.
            </p>
          </Reveal>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {genres.map((genre) => {
              const count = books.filter((b) => b.genreId === genre.id).length;
              return (
                <StaggerItem key={genre.id}>
                  <Link
                    href={`/books?genre=${genre.slug}`}
                    className="group relative flex flex-col justify-between overflow-hidden aspect-[4/5] p-6 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 border border-[#20201E]/10"
                    style={{ backgroundColor: genre.surfaceColor || "#EFEBE3" }}
                  >
                    {genre.imageUrl && (
                      <>
                        <img
                          src={genre.imageUrl}
                          alt=""
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#1A1917]/82 via-[#1A1917]/28 to-[#1A1917]/15"
                        />
                      </>
                    )}

                    <div
                      className={`relative z-10 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] ${
                        genre.imageUrl ? "text-[#F8F6F1]/80" : "text-[#77736D]"
                      }`}
                    >
                      <span>{count > 0 ? `${count} ${count === 1 ? "Title" : "Titles"}` : "Coming Soon"}</span>
                      <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                    </div>

                    <div
                      className={`relative z-10 ${
                        genre.imageUrl ? "text-[#F8F6F1]" : "text-[#20201E]"
                      }`}
                    >
                      <h3 className="font-serif text-2xl sm:text-[26px] leading-tight">
                        {genre.name}
                      </h3>
                      <p
                        className={`mt-2 text-xs leading-relaxed line-clamp-2 ${
                          genre.imageUrl ? "text-[#EFEBE3]/85" : "text-[#5C5852]"
                        }`}
                      >
                        {genre.description}
                      </p>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {/* SECTION 7: THE AUTHOR'S THOUGHTS (JOURNAL) */}
      <section className="py-20 sm:py-28 lg:py-32">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
            <div className="max-w-xl">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-2">
                The Journal
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl text-[#20201E] tracking-tight">
                {siteSettings.homepageSections.journalHeading}
              </h2>
              <p className="mt-3 text-base text-[#5C5852]">
                {siteSettings.homepageSections.journalSubheading}
              </p>
            </div>
            <Link
              href="/journal"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-medium text-[#20201E] hover:text-[#A66B4B] transition-colors nav-link-underline"
            >
              Read All Essays
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </Reveal>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
            {journalPosts.slice(0, 3).map((post) => (
              <StaggerItem key={post.id}>
                <article className="group flex flex-col h-full">
                  <Link
                    href={`/journal/${post.slug}`}
                    className="block aspect-[16/10] w-full overflow-hidden bg-[#EFEBE3] mb-5"
                  >
                    {post.coverImageUrl ? (
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-[#77736D]">
                        <BookOpen className="w-8 h-8 opacity-40" />
                      </div>
                    )}
                  </Link>
                  <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-[#77736D] mb-2.5">
                    <span className="text-[#A66B4B]">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(post.publishedAt)}</span>
                  </div>
                  <Link href={`/journal/${post.slug}`}>
                    <h3 className="font-serif text-2xl leading-[1.22] text-[#20201E] group-hover:text-[#A66B4B] transition-colors">
                      {post.title}
                    </h3>
                  </Link>
                  <p className="mt-3 text-sm text-[#5C5852] leading-relaxed line-clamp-3">
                    {post.excerpt}
                  </p>
                  <div className="mt-auto pt-5">
                    <Link
                      href={`/journal/${post.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#20201E] hover:text-[#A66B4B] transition-colors"
                    >
                      Read Essay · {post.readingTimeMinutes} min
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* SECTION 8: READER EXPERIENCES */}
      <section className="border-t border-[#20201E]/8 py-20 sm:py-28 bg-[#F8F6F1]">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-2">
                Community Notes
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-[#20201E] tracking-tight">
                {siteSettings.homepageSections.reviewsHeading}
              </h2>
              <p className="mt-2.5 text-sm text-[#77736D] max-w-lg">
                {siteSettings.homepageSections.reviewsSubheading}
              </p>
            </div>
            {homeReviews.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollReviews("prev")}
                  aria-label="Previous reader reviews"
                  className="p-3 border border-[#20201E]/20 hover:bg-[#EFEBE3] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollReviews("next")}
                  aria-label="Next reader reviews"
                  className="p-3 border border-[#20201E]/20 hover:bg-[#EFEBE3] transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </Reveal>

          {homeReviews.length === 0 ? (
            <Reveal className="border border-[#20201E]/12 bg-[#EFEBE3]/55 px-8 py-14 sm:py-16 text-center">
              <Quote className="w-7 h-7 text-[#B59A72] mx-auto mb-5" aria-hidden="true" />
              <p className="font-serif text-2xl sm:text-3xl text-[#20201E] max-w-xl mx-auto leading-snug">
                No reader reviews have been published yet—and we never invent them.
              </p>
              <p className="mt-3 text-sm text-[#5C5852] max-w-lg mx-auto leading-relaxed">
                Have you read one of our editions? Share an honest reflection on its book page. Approved reviews appear right here for future readers.
              </p>
              <Link
                href="/books"
                className="mt-7 inline-flex items-center gap-2 border border-[#20201E]/25 px-7 py-3 text-xs uppercase tracking-[0.18em] text-[#20201E] hover:bg-[#20201E] hover:text-[#F8F6F1] transition-colors"
              >
                Choose a Book to Review
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </Reveal>
          ) : (
            <div
              ref={reviewTrackRef}
              className="flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
              data-active-index={activeReviewIdx}
            >
              {homeReviews.map((review) => (
                <article
                  key={review.id}
                  className="snap-start shrink-0 w-[88%] sm:w-[48%] lg:w-[32%] bg-[#EFEBE3]/70 border border-[#20201E]/10 p-8 flex flex-col"
                >
                  <div className="flex items-center gap-1 mb-5" aria-label={`Rated ${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < review.rating
                            ? "fill-[#A66B4B] text-[#A66B4B]"
                            : "text-[#C8C3BA]"
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  {review.title && (
                    <h3 className="font-serif text-xl text-[#20201E] mb-2">
                      {review.title}
                    </h3>
                  )}
                  <p className="text-sm text-[#4F4C46] leading-relaxed flex-1">
                    “{review.comment}”
                  </p>
                  <div className="mt-6 pt-4 border-t border-[#20201E]/10 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#20201E]">
                        {review.reviewerName}
                      </p>
                      {review.bookTitle && (
                        <p className="text-xs text-[#77736D] italic font-serif">
                          {review.bookTitle}
                        </p>
                      )}
                    </div>
                    {review.verifiedPurchase && (
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#A66B4B]">
                        Verified
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 9: NEWSLETTER */}
      <NewsletterSection
        heading={siteSettings.homepageSections.newsletterHeading}
        description={siteSettings.homepageSections.newsletterDescription}
      />
    </div>
  );
}
