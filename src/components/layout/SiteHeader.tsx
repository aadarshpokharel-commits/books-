"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  ShoppingBag,
  User,
  X,
  Home,
  BookOpen,
  Feather,
  Mail,
} from "lucide-react";
import { Book, Genre, SiteSettings } from "@/types/store";
import { useStore } from "@/components/providers/StoreProvider";
import { cn, formatCurrency, getBookPriceRange } from "@/lib/format";

const NAV_LINKS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Books", href: "/books", icon: BookOpen },
  { label: "About", href: "/about", icon: User },
  { label: "Journal", href: "/journal", icon: Feather },
  { label: "Contact", href: "/contact", icon: Mail },
];

export function SiteHeader({
  siteSettings,
  books,
  genres,
}: {
  siteSettings: SiteSettings;
  books: Book[];
  genres: Genre[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, openCart, isSearchOpen, openSearch, closeSearch } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 28);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSearchOpen, closeSearch]);

  // Hide global storefront chrome on /admin routes for a focused workspace
  if (pathname?.startsWith("/admin")) return null;

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return books.slice(0, 4);
    return books.filter((b) => {
      const genreName =
        genres.find((g) => g.id === b.genreId)?.name.toLowerCase() || "";
      return (
        b.title.toLowerCase().includes(q) ||
        b.subtitle.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        genreName.includes(q)
      );
    });
  }, [searchQuery, books, genres]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    closeSearch();
    router.push(q ? `/books?q=${encodeURIComponent(q)}` : "/books");
  };

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-50 w-full transition-all duration-300",
          scrolled
            ? "bg-[#F8F6F1]/94 backdrop-blur-md border-b border-[#20201E]/10 shadow-[0_2px_20px_-14px_rgba(32,32,30,0.22)]"
            : "bg-[#F8F6F1]/75 border-b border-transparent"
        )}
      >
        <div className="mx-auto flex max-w-[1380px] items-center justify-between px-5 sm:px-8 lg:px-12 h-[74px] sm:h-[82px]">
          {/* Left: Wordmark */}
          <Link
            href="/"
            className="flex flex-col leading-none group shrink-0"
            aria-label={`${siteSettings.brandName} — Home`}
          >
            <span className="font-serif text-[17px] sm:text-[19px] tracking-[0.14em] uppercase font-medium text-[#20201E] group-hover:text-[#A66B4B] transition-colors">
              {siteSettings.brandName}
            </span>
            <span className="text-[9px] tracking-[0.26em] uppercase text-[#77736D] mt-1 hidden sm:block">
              {siteSettings.authorName}
            </span>
          </Link>

          {/* Center: Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 lg:gap-10"
          >
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  data-active={active}
                  className={cn(
                    "nav-link-underline text-[12px] uppercase tracking-[0.16em] font-medium transition-colors",
                    active
                      ? "text-[#20201E]"
                      : "text-[#5C5852] hover:text-[#20201E]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search books"
              className="p-2.5 text-[#20201E]/80 hover:text-[#A66B4B] transition-colors rounded-sm"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>
            <Link
              href="/account"
              aria-label="Reader Account & Orders"
              className="inline-flex p-2.5 text-[#20201E]/80 hover:text-[#A66B4B] transition-colors rounded-sm"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </Link>
            <button
              type="button"
              onClick={openCart}
              aria-label={`Shopping bag with ${itemCount} items`}
              className="relative inline-flex items-center gap-1.5 p-2.5 text-[#20201E]/85 hover:text-[#A66B4B] transition-colors rounded-sm"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span
                className={cn(
                  "text-[11px] font-medium tabular-nums min-w-[18px] h-[18px] rounded-full inline-flex items-center justify-center transition-colors",
                  itemCount > 0
                    ? "bg-[#A66B4B] text-[#F8F6F1]"
                    : "bg-[#EFEBE3] text-[#77736D]"
                )}
              >
                {itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Floating Rounded Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-[400px] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-center justify-between gap-1 rounded-full bg-[#F8F6F1]/94 backdrop-blur-md border border-[#20201E]/12 p-1.5 shadow-[0_12px_34px_-12px_rgba(32,32,30,0.34)]">
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 px-1 transition-colors min-h-[48px]",
                  active
                    ? "text-[#F8F6F1]"
                    : "text-[#5C5852] hover:text-[#20201E]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-bottom-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#20201E] shadow-sm"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={cn(
                    "relative z-10 w-[17px] h-[17px]",
                    active && "text-[#F8F6F1]"
                  )}
                  strokeWidth={active ? 1.9 : 1.6}
                  aria-hidden="true"
                />
                <span className="relative z-10 text-[9.5px] tracking-[0.06em] font-medium leading-none">
                  {link.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Search Overlay */}
      <AnimatePresence>
        {isSearchOpen && (
          <div
            className="fixed inset-0 z-[85] flex items-start justify-center pt-[10vh] px-4"
            role="dialog"
            aria-modal="true"
            aria-label="Search Catalogue"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#20201E]/45 backdrop-blur-[3px]"
              onClick={closeSearch}
            />
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-2xl bg-[#F8F6F1] shadow-2xl border border-[#20201E]/12 overflow-hidden"
            >
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center gap-3 px-6 py-4 border-b border-[#20201E]/10"
              >
                <Search className="w-5 h-5 text-[#77736D] shrink-0" aria-hidden="true" />
                <label htmlFor="global-search-input" className="visually-hidden">
                  Search books, genres, or themes
                </label>
                <input
                  id="global-search-input"
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, genre, or theme..."
                  className="w-full bg-transparent text-base sm:text-lg text-[#20201E] placeholder:text-[#77736D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={closeSearch}
                  aria-label="Close search"
                  className="p-1.5 text-[#77736D] hover:text-[#20201E]"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>

              <div className="p-6 max-h-[60vh] overflow-y-auto">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#77736D] mb-4">
                  {searchQuery.trim()
                    ? `Results (${filteredBooks.length})`
                    : "From The Catalogue"}
                </p>

                {filteredBooks.length === 0 ? (
                  <p className="text-sm text-[#77736D] py-6 text-center">
                    No books match “{searchQuery}”. Try another title or browse all genres.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#20201E]/8">
                    {filteredBooks.map((book) => {
                      const genreName = genres.find(
                        (g) => g.id === book.genreId
                      )?.name;
                      const range = getBookPriceRange(book.formats);
                      return (
                        <li key={book.id}>
                          <Link
                            href={`/books/${book.slug}`}
                            onClick={closeSearch}
                            className="flex items-center justify-between gap-4 py-3.5 group"
                          >
                            <div className="min-w-0">
                              <p className="font-serif text-lg text-[#20201E] group-hover:text-[#A66B4B] transition-colors truncate">
                                {book.title}
                              </p>
                              <p className="text-xs text-[#77736D] mt-0.5 truncate">
                                {genreName ? `${genreName} · ` : ""}
                                {book.subtitle || book.author}
                              </p>
                            </div>
                            <span className="text-xs text-[#20201E] tabular-nums shrink-0">
                              From{" "}
                              {formatCurrency(
                                range.min,
                                siteSettings.currencySymbol,
                                siteSettings.currency
                              )}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="mt-5 pt-4 border-t border-[#20201E]/10 flex flex-wrap gap-2">
                  {genres.slice(0, 6).map((g) => (
                    <Link
                      key={g.id}
                      href={`/books?genre=${g.slug}`}
                      onClick={closeSearch}
                      className="text-xs px-3 py-1.5 bg-[#EFEBE3] text-[#4F4C46] hover:bg-[#20201E] hover:text-[#F8F6F1] transition-colors"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
