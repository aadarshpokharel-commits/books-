"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Download,
  BookOpen,
} from "lucide-react";
import { Book, Genre, Review } from "@/types/store";
import { BookCover } from "@/components/ui/BookCover";
import { BookCard } from "@/components/books/BookCard";
import { useStore } from "@/components/providers/StoreProvider";
import { formatCurrency, formatDate } from "@/lib/format";

interface BookDetailClientProps {
  book: Book;
  genre?: Genre;
  relatedBooks: Book[];
  allGenres: Genre[];
  reviews: Review[];
  currency: string;
  currencySymbol: string;
}

/**
 * GENRE-ADAPTIVE DESIGN ENGINE (System B inside System A)
 * Uses the book's configurable `visualTheme` for its hero stage, accent,
 * background mood, decorative treatment, and typography contrast while
 * keeping global nav, buttons, checkout, and footer unified with the master brand.
 */
export function BookDetailClient({
  book,
  genre,
  relatedBooks,
  allGenres,
  reviews,
  currency,
  currencySymbol,
}: BookDetailClientProps) {
  const router = useRouter();
  const { addToCart, notify } = useStore();
  const theme = book.visualTheme || {
    mode: "light" as const,
    accentColor: "#A66B4B",
    backgroundColor: "#F8F6F1",
    surfaceColor: "#EFEBE3",
    textColor: "#20201E",
    mutedTextColor: "#77736D",
    decorativeStyle: "minimal" as const,
    layoutPreference: "editorial" as const,
    spineColor: "#2B2927",
  };
  const isDark = theme.mode === "dark";

  const availableFormats = book.formats.filter((f) => f.isAvailable);
  const [selectedFormatId, setSelectedFormatId] = useState(
    availableFormats[0]?.id || book.formats[0]?.id || ""
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string>("cover");

  // Review submission state
  const [reviewName, setReviewName] = useState("");
  const [reviewEmail, setReviewEmail] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewStatus, setReviewStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [reviewMessage, setReviewMessage] = useState("");

  const selectedFormat =
    availableFormats.find((f) => f.id === selectedFormatId) ||
    book.formats[0];

  const isOutOfStock =
    !selectedFormat ||
    (!selectedFormat.isDigital && selectedFormat.inventoryCount <= 0);

  const handleAdd = (goToCheckout: boolean) => {
    if (!selectedFormat || isOutOfStock) return;
    addToCart(
      {
        bookId: book.id,
        bookSlug: book.slug,
        title: book.title,
        author: book.author,
        coverImageUrl: book.coverImageUrl,
        coverHasTypography: book.coverHasTypography,
        spineColor: theme.spineColor || "#2B2927",
        accentColor: theme.accentColor || "#A66B4B",
        formatId: selectedFormat.id,
        formatType: selectedFormat.formatType,
        formatLabel: selectedFormat.label,
        unitPrice: selectedFormat.price,
        isDigital: selectedFormat.isDigital,
        quantity: selectedFormat.isDigital ? 1 : quantity,
        maxStock: selectedFormat.isDigital ? 1 : selectedFormat.inventoryCount,
      },
      !goToCheckout
    );
    if (goToCheckout) router.push("/checkout");
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewStatus("sending");
    setReviewMessage("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: book.id,
          reviewerName: reviewName,
          reviewerEmail: reviewEmail,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewStatus("error");
        setReviewMessage(data.error || "Could not submit review.");
      } else {
        setReviewStatus("sent");
        setReviewMessage(
          "Thank you for sharing your reflection. Reviews are published after author moderation."
        );
        setReviewName("");
        setReviewEmail("");
        setReviewTitle("");
        setReviewComment("");
        notify("Review submitted for moderation.");
      }
    } catch {
      setReviewStatus("error");
      setReviewMessage("Network error. Please try again.");
    }
  };

  return (
    <div>
      {/* SYSTEM B: GENRE-ADAPTIVE HERO STAGE */}
      <section
        className="relative overflow-hidden transition-colors duration-500"
        style={{
          backgroundColor: theme.backgroundColor,
          color: theme.textColor,
        }}
      >
        {/* Optional atmospheric background artwork */}
        {theme.decorativeStyle === "atmospheric" && theme.heroImageUrl && (
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            <img
              src={theme.heroImageUrl}
              alt=""
              className="h-full w-full object-cover opacity-22 mix-blend-luminosity"
            />
            <div
              className="absolute inset-0"
              style={{
                background: isDark
                  ? `linear-gradient(180deg, ${theme.backgroundColor}cc 0%, ${theme.backgroundColor}99 50%, ${theme.backgroundColor} 100%)`
                  : `linear-gradient(180deg, ${theme.backgroundColor}e6 0%, ${theme.backgroundColor}cc 60%, ${theme.backgroundColor} 100%)`,
              }}
            />
          </div>
        )}

        {theme.decorativeStyle === "geometric" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 bottom-0 w-1/3 border-l opacity-15"
            style={{ borderColor: theme.accentColor }}
          />
        )}

        <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 pt-10 pb-20 sm:pt-14 sm:pb-24">
          {/* Breadcrumb */}
          <div className="mb-10 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em]">
            <Link
              href="/books"
              className="inline-flex items-center gap-1.5 opacity-75 hover:opacity-100 transition-opacity"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Bookstore
            </Link>
            {genre && (
              <>
                <span aria-hidden="true" className="opacity-40">
                  /
                </span>
                <Link
                  href={`/books?genre=${genre.slug}`}
                  className="hover:underline"
                  style={{ color: theme.accentColor }}
                >
                  {genre.name}
                </Link>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Left: Cover & Optional Gallery */}
            <div className="lg:col-span-5 space-y-5">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="p-8 sm:p-12 flex items-center justify-center"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                {activeImage === "cover" ? (
                  <div className="w-full max-w-[320px]">
                    <BookCover book={book} size="hero" priority />
                  </div>
                ) : (
                  <div className="aspect-[2/3] w-full max-w-[320px] overflow-hidden book-jacket-shadow-lg">
                    <img
                      src={activeImage}
                      alt={`${book.title} preview`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </motion.div>

              {book.galleryImages.length > 0 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setActiveImage("cover")}
                    className={`w-16 aspect-[2/3] overflow-hidden border transition-opacity shrink-0 ${
                      activeImage === "cover"
                        ? "opacity-100 ring-2"
                        : "opacity-65 hover:opacity-100"
                    }`}
                    style={{
                      borderColor:
                        activeImage === "cover"
                          ? theme.accentColor
                          : "transparent",
                    }}
                    aria-label="Show book cover"
                  >
                    <img
                      src={book.coverImageUrl}
                      alt="Cover thumbnail"
                      className="h-full w-full object-cover"
                    />
                  </button>
                  {book.galleryImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(imgUrl)}
                      className={`w-16 aspect-[2/3] overflow-hidden border transition-opacity shrink-0 ${
                        activeImage === imgUrl
                          ? "opacity-100 ring-2"
                          : "opacity-65 hover:opacity-100"
                      }`}
                      style={{
                        borderColor:
                          activeImage === imgUrl
                            ? theme.accentColor
                            : "transparent",
                      }}
                      aria-label={`Show preview image ${idx + 1}`}
                    >
                      <img
                        src={imgUrl}
                        alt={`Gallery preview ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Metadata & Purchase Module */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.2em]">
                {genre && (
                  <span
                    className="px-3 py-1 font-medium"
                    style={{
                      backgroundColor: isDark
                        ? "rgba(248,246,241,0.12)"
                        : "rgba(32,32,30,0.07)",
                      color: theme.accentColor,
                    }}
                  >
                    {genre.name}
                  </span>
                )}
                <span style={{ color: theme.mutedTextColor }}>
                  By {book.author}
                </span>
              </div>

              <div>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] leading-[1.08] tracking-tight text-balance">
                  {book.title}
                </h1>
                {book.subtitle && (
                  <p
                    className="mt-3 font-serif italic text-xl sm:text-2xl"
                    style={{ color: theme.mutedTextColor }}
                  >
                    {book.subtitle}
                  </p>
                )}
              </div>

              <p
                className="text-base sm:text-lg leading-relaxed max-w-2xl"
                style={{ color: isDark ? "#E6DFD5" : "#43403A" }}
              >
                {book.shortDescription}
              </p>

              {/* Price Display */}
              {selectedFormat && (
                <div className="flex items-baseline gap-3 pt-2">
                  <span className="font-serif text-3xl sm:text-4xl tabular-nums">
                    {formatCurrency(selectedFormat.price, currencySymbol, currency)}
                  </span>
                  {selectedFormat.compareAtPrice &&
                    selectedFormat.compareAtPrice > selectedFormat.price && (
                      <span
                        className="text-base line-through tabular-nums opacity-60"
                        style={{ color: theme.mutedTextColor }}
                      >
                        {formatCurrency(
                          selectedFormat.compareAtPrice,
                          currencySymbol,
                          currency
                        )}
                      </span>
                    )}
                </div>
              )}

              {/* Format Selector */}
              <div className="space-y-3 pt-2">
                <span
                  className="block text-[11px] uppercase tracking-[0.18em]"
                  style={{ color: theme.mutedTextColor }}
                >
                  Select Edition / Format
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {book.formats.map((fmt) => {
                    const active = selectedFormat?.id === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        disabled={!fmt.isAvailable}
                        onClick={() => {
                          setSelectedFormatId(fmt.id);
                          setQuantity(1);
                        }}
                        className="text-left p-4 border transition-all disabled:opacity-40"
                        style={{
                          backgroundColor: active
                            ? theme.surfaceColor
                            : "transparent",
                          borderColor: active
                            ? theme.accentColor
                            : isDark
                            ? "rgba(248,246,241,0.2)"
                            : "rgba(32,32,30,0.2)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs uppercase tracking-[0.12em] font-medium">
                            {fmt.formatType}
                          </span>
                          {fmt.isDigital ? (
                            <Download className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
                          ) : (
                            <BookOpen className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-1.5 font-serif text-lg tabular-nums">
                          {formatCurrency(fmt.price, currencySymbol, currency)}
                        </p>
                        <p
                          className="text-[11px] mt-0.5 truncate"
                          style={{ color: theme.mutedTextColor }}
                        >
                          {fmt.isDigital
                            ? "Instant link after verified payment"
                            : fmt.inventoryCount > 0
                            ? `${fmt.inventoryCount} in stock`
                            : "Out of stock"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & CTA Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-4">
                {selectedFormat && !selectedFormat.isDigital && (
                  <div
                    className="inline-flex items-center justify-between border sm:w-32 h-[52px]"
                    style={{
                      borderColor: isDark
                        ? "rgba(248,246,241,0.25)"
                        : "rgba(32,32,30,0.25)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="px-3.5 h-full hover:opacity-75"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-medium tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) =>
                          Math.min(selectedFormat.inventoryCount, q + 1)
                        )
                      }
                      aria-label="Increase quantity"
                      className="px-3.5 h-full hover:opacity-75"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => handleAdd(false)}
                  className="flex-1 h-[52px] inline-flex items-center justify-center gap-2 px-7 text-xs uppercase tracking-[0.18em] font-medium transition-opacity hover:opacity-90 disabled:opacity-40"
                  style={{
                    backgroundColor: isDark ? "#F8F6F1" : "#20201E",
                    color: isDark ? "#20201E" : "#F8F6F1",
                  }}
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  {isOutOfStock ? "Currently Out of Stock" : "Add to Cart"}
                </button>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => handleAdd(true)}
                  className="h-[52px] inline-flex items-center justify-center gap-2 px-7 text-xs uppercase tracking-[0.18em] font-medium transition-opacity hover:opacity-90 disabled:opacity-40"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: "#F8F6F1",
                  }}
                >
                  Buy Now
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Availability note */}
              <div
                className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs"
                style={{ color: theme.mutedTextColor }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" style={{ color: theme.accentColor }} />
                  {isOutOfStock
                    ? "Temporarily unavailable"
                    : selectedFormat?.isDigital
                    ? "Protected digital download"
                    : "In stock — ships within 2 business days"}
                </span>
                {book.isbn && <span>ISBN {book.isbn}</span>}
                {book.pages && <span>{book.pages} pages</span>}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* BELOW HERO: UNIFIED MASTER EDITORIAL BODY */}
      <div className="bg-[#F8F6F1] text-[#20201E] border-t border-[#20201E]/10">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
            {/* About the Book */}
            <div className="lg:col-span-7 space-y-12">
              <section>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-3">
                  About The Book
                </p>
                <div className="space-y-4 text-base sm:text-[17px] leading-[1.82] text-[#35332F]">
                  {book.fullDescription.split("\n\n").map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              </section>

              {book.keyThemes.length > 0 && (
                <section className="pt-8 border-t border-[#20201E]/10">
                  <h2 className="font-serif text-3xl text-[#20201E] mb-6">
                    Key Themes
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {book.keyThemes.map((t, i) => (
                      <li
                        key={i}
                        className="flex gap-3 p-4 bg-[#EFEBE3]/65 border border-[#20201E]/8 text-sm text-[#35332F] leading-relaxed"
                      >
                        <Sparkles
                          className="w-4 h-4 text-[#A66B4B] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {book.whatToExpect.length > 0 && (
                <section className="pt-8 border-t border-[#20201E]/10">
                  <h2 className="font-serif text-3xl text-[#20201E] mb-6">
                    What Readers Can Expect
                  </h2>
                  <ul className="space-y-3">
                    {book.whatToExpect.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-base text-[#4F4C46]"
                      >
                        <Check
                          className="w-4 h-4 text-[#A66B4B] shrink-0 mt-1.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {/* Specifications Table */}
            <aside className="lg:col-span-5">
              <div className="bg-[#EFEBE3]/70 border border-[#20201E]/10 p-8 sm:p-10 sticky top-28">
                <h2 className="font-serif text-2xl text-[#20201E] mb-6">
                  Edition Specifications
                </h2>
                <dl className="divide-y divide-[#20201E]/10 text-sm">
                  {[
                    ["Author", book.author],
                    ["Publisher", book.publisher],
                    ["Genre", genre?.name || "Literature"],
                    ["Language", book.language],
                    ["Pages", book.pages ? `${book.pages}` : "—"],
                    ["Published", formatDate(book.publishedDate)],
                    ["ISBN", book.isbn || "—"],
                    ["Dimensions", book.dimensions || "—"],
                    ["Weight", book.weight || "—"],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <dt className="text-[#77736D]">{label}</dt>
                      <dd className="text-[#20201E] font-medium text-right">
                        {val}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </aside>
          </div>

          {/* Reader Reviews & Submission */}
          <section className="mt-20 pt-16 border-t border-[#20201E]/10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
              <div className="lg:col-span-7 space-y-6">
                <h2 className="font-serif text-3xl sm:text-4xl text-[#20201E]">
                  Reader Reviews
                </h2>
                {reviews.length === 0 ? (
                  <p className="text-base text-[#5C5852] bg-[#EFEBE3]/55 border border-[#20201E]/10 p-8 leading-relaxed">
                    No published reviews for this edition yet. If you have read{" "}
                    <em>{book.title}</em>, leave a thoughtful review using the
                    form—it will appear here once moderated.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {reviews.map((rev) => (
                      <article
                        key={rev.id}
                        className="border border-[#20201E]/10 bg-white p-6 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < rev.rating
                                    ? "fill-[#A66B4B] text-[#A66B4B]"
                                    : "text-[#D4CFC7]"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-[#77736D]">
                            {formatDate(rev.createdAt)}
                          </span>
                        </div>
                        {rev.title && (
                          <h3 className="font-serif text-xl text-[#20201E]">
                            {rev.title}
                          </h3>
                        )}
                        <p className="text-sm text-[#4F4C46] leading-relaxed">
                          {rev.comment}
                        </p>
                        <p className="text-xs font-medium text-[#20201E]">
                          {rev.reviewerName}
                          {rev.verifiedPurchase && (
                            <span className="ml-2 text-[#A66B4B] uppercase tracking-[0.12em]">
                              Verified Reader
                            </span>
                          )}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5">
                <form
                  onSubmit={handleReviewSubmit}
                  className="bg-[#EFEBE3]/65 border border-[#20201E]/10 p-7 sm:p-8 space-y-4"
                >
                  <h3 className="font-serif text-2xl text-[#20201E]">
                    Share a Reader Review
                  </h3>
                  <p className="text-xs text-[#77736D]">
                    Submitted reviews are moderated before publication to keep feedback authentic.
                  </p>

                  <div>
                    <label htmlFor="review-name" className="editorial-label">
                      Your Name *
                    </label>
                    <input
                      id="review-name"
                      type="text"
                      required
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      className="editorial-input"
                      autoComplete="name"
                    />
                  </div>
                  <div>
                    <label htmlFor="review-email" className="editorial-label">
                      Email (kept private)
                    </label>
                    <input
                      id="review-email"
                      type="email"
                      value={reviewEmail}
                      onChange={(e) => setReviewEmail(e.target.value)}
                      className="editorial-input"
                      autoComplete="email"
                    />
                  </div>
                  <div>
                    <span className="editorial-label">Rating</span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          aria-label={`Rate ${star} out of 5 stars`}
                          className="p-1"
                        >
                          <Star
                            className={`w-5 h-5 transition-colors ${
                              star <= reviewRating
                                ? "fill-[#A66B4B] text-[#A66B4B]"
                                : "text-[#C5BEB2]"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="review-title" className="editorial-label">
                      Headline
                    </label>
                    <input
                      id="review-title"
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      className="editorial-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="review-comment" className="editorial-label">
                      Your Reflection *
                    </label>
                    <textarea
                      id="review-comment"
                      rows={4}
                      required
                      minLength={12}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="editorial-input"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={reviewStatus === "sending"}
                    className="w-full bg-[#20201E] text-[#F8F6F1] py-3 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
                  >
                    {reviewStatus === "sending" ? "Submitting..." : "Submit Review"}
                  </button>
                  {reviewMessage && (
                    <p
                      role="status"
                      className={`text-xs ${
                        reviewStatus === "error"
                          ? "text-[#9E2A2B]"
                          : "text-[#4F4C46]"
                      }`}
                    >
                      {reviewMessage}
                    </p>
                  )}
                </form>
              </div>
            </div>
          </section>

          {/* Related Books */}
          {relatedBooks.length > 0 && (
            <section className="mt-20 pt-16 border-t border-[#20201E]/10">
              <div className="flex items-end justify-between gap-4 mb-10">
                <h2 className="font-serif text-3xl sm:text-4xl text-[#20201E]">
                  More From The House
                </h2>
                <Link
                  href="/books"
                  className="text-xs uppercase tracking-[0.16em] text-[#5C5852] hover:text-[#20201E]"
                >
                  All Books →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {relatedBooks.slice(0, 3).map((b) => (
                  <BookCard
                    key={b.id}
                    book={b}
                    genre={allGenres.find((g) => g.id === b.genreId)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
