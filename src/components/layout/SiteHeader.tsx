"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  X,
  ArrowRight,
} from "lucide-react";
import { Book, Genre, SiteSettings } from "@/types/store";
import { useStore } from "@/components/providers/StoreProvider";
import { cn, formatCurrency, getBookPriceRange } from "@/lib/format";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Books", href: "/books" },
  { label: "About", href: "/about" },
  { label: "Journal", href: "/journal" },
  { label: "Contact", href: "/contact" },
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 28);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isSearchOpen && !mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSearch();
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSearchOpen, mobileMenuOpen, closeSearch]);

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
              className="hidden sm:inline-flex p-2.5 text-[#20201E]/80 hover:text-[#A66B4B] transition-colors rounded-sm"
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
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 -mr-1.5 text-[#20201E] hover:text-[#A66B4B] transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-[70] md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#20201E]/40 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.nav
              aria-label="Mobile"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-0 bottom-0 w-[82%] max-w-sm bg-[#F8F6F1] shadow-2xl px-7 py-7 flex flex-col"
            >
              <div className="flex items-center justify-between pb-6 border-b border-[#20201E]/10">
                <span className="font-serif text-base tracking-[0.14em] uppercase text-[#20201E]">
                  {siteSettings.brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 -mr-2 text-[#20201E]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className="mt-8 space-y-5">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between font-serif text-2xl text-[#20201E] hover:text-[#A66B4B] transition-colors"
                    >
                      <span>{link.label}</span>
                      <ArrowRight className="w-4 h-4 opacity-40" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8 border-t border-[#20201E]/10 space-y-3">
                <Link
                  href="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 text-sm text-[#5C5852] hover:text-[#20201E]"
                >
                  <User className="w-4 h-4" />
                  <span>Orders &amp; Account</span>
                </Link>
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>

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
