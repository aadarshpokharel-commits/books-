"use client";

import React from "react";
import { Book } from "@/types/store";
import { cn } from "@/lib/format";

interface BookCoverProps {
  book: Pick<
    Book,
    "title" | "subtitle" | "author" | "coverImageUrl" | "coverHasTypography" | "visualTheme"
  >;
  size?: "sm" | "md" | "lg" | "hero";
  priority?: boolean;
  className?: string;
  showSpine?: boolean;
}

export function BookCover({
  book,
  size = "md",
  priority = false,
  className,
  showSpine = true,
}: BookCoverProps) {
  const isDark = book.visualTheme?.mode === "dark";
  const accent = book.visualTheme?.accentColor || "#A66B4B";
  const spineColor = book.visualTheme?.spineColor || (isDark ? "#1C1A18" : "#3A3732");

  const titleSizeClass =
    size === "hero"
      ? "text-xl sm:text-2xl lg:text-[26px] leading-[1.12]"
      : size === "lg"
      ? "text-lg sm:text-xl leading-[1.15]"
      : size === "sm"
      ? "text-[11px] leading-[1.18]"
      : "text-base sm:text-lg leading-[1.16]";

  const paddingClass =
    size === "hero"
      ? "p-6 sm:p-8"
      : size === "lg"
      ? "p-5 sm:p-7"
      : size === "sm"
      ? "p-2.5"
      : "p-4 sm:p-5";

  // Split title cleanly on colon for refined editorial hierarchy
  const [mainTitle, colonSub] = book.title.includes(":")
    ? [book.title.split(":")[0], book.title.split(":").slice(1).join(":").trim()]
    : [book.title, ""];

  const effectiveSubtitle = colonSub || book.subtitle;

  const isUploadedCover =
    Boolean(book.coverImageUrl) &&
    (book.coverImageUrl.startsWith("/api/media/") ||
      book.coverImageUrl.startsWith("/uploads/") ||
      book.coverImageUrl.startsWith("https://"));

  const showOverlayTypography =
    !book.coverHasTypography && !isUploadedCover;

  return (
    <div
      className={cn(
        "relative aspect-[2/3] w-full overflow-hidden rounded-[2px] select-none transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        size === "hero" || size === "lg" ? "book-jacket-shadow-lg" : "book-jacket-shadow",
        className
      )}
      style={{
        backgroundColor: book.visualTheme?.backgroundColor || (isDark ? "#1E1D1B" : "#EFEBE3"),
      }}
    >
      {/* Underlying Cover Art / Image */}
      {book.coverImageUrl ? (
        <img
          src={book.coverImageUrl}
          alt={`${book.title} book cover`}
          fetchPriority={priority ? "high" : undefined}
          loading={priority ? undefined : "lazy"}
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        />
      ) : (
        <div
          className="h-full w-full"
          style={{
            background: isDark
              ? `linear-gradient(155deg, ${spineColor} 0%, #151413 100%)`
              : `linear-gradient(155deg, #F5F2EC 0%, ${book.visualTheme?.surfaceColor || "#E6E0D6"} 100%)`,
          }}
        />
      )}

      {/* Editable Editorial Typography Overlay (only for text-free seed/background art) */}
      {showOverlayTypography && (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isDark
                ? "linear-gradient(180deg, rgba(16,15,14,0.72) 0%, rgba(16,15,14,0.12) 45%, rgba(16,15,14,0.78) 100%)"
                : "linear-gradient(180deg, rgba(248,246,241,0.88) 0%, rgba(248,246,241,0.22) 46%, rgba(248,246,241,0.82) 100%)",
            }}
          />
          <div
            className={cn(
              "absolute inset-0 flex flex-col justify-between text-center",
              paddingClass,
              isDark ? "text-[#F8F6F1]" : "text-[#20201E]"
            )}
          >
            {/* Top hairline & Title */}
            <div className="flex flex-col items-center">
              {size !== "sm" && (
                <span
                  className="text-[8px] sm:text-[9px] uppercase tracking-[0.26em] font-medium mb-2.5 opacity-80"
                  style={{ color: isDark ? "#E5D3BD" : accent }}
                >
                  Author&apos;s Edition
                </span>
              )}
              <div
                className={cn(
                  "font-serif font-medium tracking-[-0.015em] text-balance",
                  titleSizeClass
                )}
              >
                {mainTitle}
              </div>
              {effectiveSubtitle && size !== "sm" && (
                <p
                  className={cn(
                    "mt-2 font-sans tracking-[0.04em] leading-snug max-w-[90%]",
                    size === "hero" || size === "lg"
                      ? "text-[10px] sm:text-[11px]"
                      : "text-[9px] sm:text-[10px]",
                    isDark ? "text-[#E7E0D6]/85" : "text-[#494640]/90"
                  )}
                >
                  {effectiveSubtitle}
                </p>
              )}
              {size !== "sm" && (
                <div
                  className="mt-3 h-px w-8 opacity-65"
                  style={{ backgroundColor: accent }}
                  aria-hidden="true"
                />
              )}
            </div>

            {/* Bottom Author Name */}
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "font-sans uppercase tracking-[0.22em] font-medium",
                  size === "sm" ? "text-[7px]" : "text-[9px] sm:text-[10px]",
                  isDark ? "text-[#F2ECE3]/90" : "text-[#20201E]/85"
                )}
              >
                {book.author}
              </span>
            </div>
          </div>
        </>
      )}

      {/* Subtle realistic bookbinding spine crease & light sheen */}
      {showSpine && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[6%]"
            style={{
              background:
                "linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.14) 40%, rgba(0,0,0,0.08) 70%, transparent 100%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/10"
          />
        </>
      )}
    </div>
  );
}
