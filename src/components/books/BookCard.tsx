"use client";

import React from "react";
import Link from "next/link";
import { Book, Genre } from "@/types/store";
import { BookCover } from "@/components/ui/BookCover";
import { useStore } from "@/components/providers/StoreProvider";
import { cn, formatCurrency, getBookPriceRange } from "@/lib/format";
import { ArrowUpRight, ShoppingBag } from "lucide-react";

interface BookCardProps {
  book: Book;
  genre?: Genre;
  variant?: "default" | "featured" | "compact";
  className?: string;
}

export function BookCard({
  book,
  genre,
  variant = "default",
  className,
}: BookCardProps) {
  const { addToCart, currency, currencySymbol } = useStore();
  const range = getBookPriceRange(book.formats);
  const primaryFormat =
    book.formats.find((f) => f.isAvailable && !f.isDigital && f.inventoryCount > 0) ||
    book.formats.find((f) => f.isAvailable) ||
    book.formats[0];

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!primaryFormat) return;
    addToCart({
      bookId: book.id,
      bookSlug: book.slug,
      title: book.title,
      author: book.author,
      coverImageUrl: book.coverImageUrl,
      coverHasTypography: book.coverHasTypography,
      spineColor: book.visualTheme?.spineColor || "#2B2927",
      accentColor: book.visualTheme?.accentColor || "#A66B4B",
      formatId: primaryFormat.id,
      formatType: primaryFormat.formatType,
      formatLabel: primaryFormat.label,
      unitPrice: primaryFormat.price,
      isDigital: primaryFormat.isDigital,
      quantity: 1,
      maxStock: primaryFormat.isDigital ? 1 : primaryFormat.inventoryCount,
    });
  };

  const formatLabelSummary =
    book.formats.length > 1
      ? book.formats
          .filter((f) => f.isAvailable)
          .map((f) =>
            f.formatType === "ebook"
              ? "Ebook"
              : f.formatType.charAt(0).toUpperCase() + f.formatType.slice(1)
          )
          .join(" · ")
      : primaryFormat?.label || "";

  return (
    <article
      className={cn(
        "group flex flex-col h-full transition-colors duration-300",
        variant === "featured" && "md:grid md:grid-cols-12 md:gap-8 lg:gap-12 items-center",
        className
      )}
    >
      {/* Book Cover Stage — uniform size across all cards */}
      <Link
        href={`/books/${book.slug}`}
        className={cn(
          "relative block overflow-hidden px-7 py-10 sm:px-10 sm:py-12 flex items-center justify-center transition-colors duration-500",
          variant === "featured"
            ? "md:col-span-6 lg:col-span-6"
            : "w-full aspect-[4/5]"
        )}
        style={{
          backgroundColor:
            book.visualTheme?.mode === "dark"
              ? book.visualTheme.surfaceColor || "#242220"
              : book.visualTheme?.surfaceColor || "#EFEBE3",
        }}
      >
        <div
          className={cn(
            "w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:scale-[1.02]",
            variant === "featured" ? "max-w-[260px]" : "max-w-[220px]"
          )}
        >
          <BookCover
            book={book}
            size={variant === "featured" ? "lg" : "md"}
          />
        </div>
        {book.featured && (
          <span className="absolute top-4 left-4 text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 bg-[#F8F6F1]/92 text-[#20201E] backdrop-blur-sm">
            Featured
          </span>
        )}
      </Link>

      {/* Editorial Details */}
      <div
        className={cn(
          "flex flex-col flex-1",
          variant === "featured" ? "md:col-span-6 lg:col-span-6 pt-6 md:pt-0" : "pt-5"
        )}
      >
        <div className="flex items-center justify-between gap-3 text-[11px] uppercase tracking-[0.16em] text-[#77736D]">
          <span>{genre?.name || "Publication"}</span>
          <span className="tabular-nums text-[#20201E] font-medium">
            {range.min === range.max
              ? formatCurrency(range.min, currencySymbol, currency)
              : `${formatCurrency(range.min, currencySymbol, currency)} – ${formatCurrency(range.max, currencySymbol, currency)}`}
          </span>
        </div>

        <Link href={`/books/${book.slug}`} className="mt-2.5 block">
          <h3
            className={cn(
              "font-serif text-[#20201E] group-hover:text-[#A66B4B] transition-colors leading-[1.2] text-balance",
              variant === "featured"
                ? "text-3xl sm:text-4xl"
                : "text-xl sm:text-[22px]"
            )}
          >
            {book.title}
          </h3>
        </Link>

        {book.subtitle && (
          <p className="mt-1.5 text-sm text-[#77736D] italic font-serif">
            {book.subtitle}
          </p>
        )}

        <p
          className={cn(
            "mt-3 text-sm text-[#4F4C46] leading-relaxed",
            variant === "featured" ? "max-w-lg" : "line-clamp-2"
          )}
        >
          {book.shortDescription}
        </p>

        <div className="mt-auto pt-5 flex flex-col gap-3">
          <div className="flex items-center justify-between text-[11px] text-[#77736D] border-t border-[#20201E]/10 pt-3">
            <span>{book.author}</span>
            <span className="truncate ml-2">{formatLabelSummary}</span>
          </div>

          <div className="flex items-center gap-3">
            {primaryFormat && (
              <button
                type="button"
                onClick={handleQuickAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] hover:bg-[#A66B4B] transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                Add to Cart
              </button>
            )}
            <Link
              href={`/books/${book.slug}`}
              className="inline-flex items-center justify-center gap-1 border border-[#20201E]/25 px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] text-[#20201E] hover:border-[#20201E] hover:bg-[#EFEBE3] transition-colors"
            >
              View
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
