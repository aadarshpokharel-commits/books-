"use client";

import React, { useMemo, useState } from "react";
import { Book, Genre } from "@/types/store";
import { BookCard } from "@/components/books/BookCard";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { getBookPriceRange } from "@/lib/format";

interface BookstoreClientProps {
  books: Book[];
  genres: Genre[];
  initialGenre?: string;
  initialQuery?: string;
}

const ITEMS_PER_PAGE = 6;

export function BookstoreClient({
  books,
  genres,
  initialGenre = "all",
  initialQuery = "",
}: BookstoreClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedGenre, setSelectedGenre] = useState(initialGenre);
  const [selectedFormat, setSelectedFormat] = useState("all");
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [sortBy, setSortBy] = useState<
    "curated" | "newest" | "price-asc" | "price-desc" | "title"
  >("curated");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = books.filter((book) => {
      const genre = genres.find((g) => g.id === book.genreId);
      if (selectedGenre !== "all" && genre?.slug !== selectedGenre) return false;
      if (onlyFeatured && !book.featured) return false;
      if (
        selectedFormat !== "all" &&
        !book.formats.some((f) => f.isAvailable && f.formatType === selectedFormat)
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          book.title,
          book.subtitle,
          book.author,
          book.shortDescription,
          genre?.name ?? "",
          ...book.keyThemes,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "newest") {
      sorted.sort(
        (a, b) =>
          new Date(b.publishedDate || b.createdAt).getTime() -
          new Date(a.publishedDate || a.createdAt).getTime()
      );
    } else if (sortBy === "price-asc") {
      sorted.sort(
        (a, b) =>
          getBookPriceRange(a.formats).min - getBookPriceRange(b.formats).min
      );
    } else if (sortBy === "price-desc") {
      sorted.sort(
        (a, b) =>
          getBookPriceRange(b.formats).min - getBookPriceRange(a.formats).min
      );
    } else if (sortBy === "title") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      sorted.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return sorted;
  }, [books, genres, query, selectedGenre, selectedFormat, onlyFeatured, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const resetFilters = () => {
    setQuery("");
    setSelectedGenre("all");
    setSelectedFormat("all");
    setOnlyFeatured(false);
    setSortBy("curated");
    setPage(1);
  };

  const hasFilters =
    query.trim() !== "" ||
    selectedGenre !== "all" ||
    selectedFormat !== "all" ||
    onlyFeatured;

  return (
    <div className="space-y-10">
      {/* Filter Toolbar */}
      <div className="border-y border-[#20201E]/12 py-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#77736D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="bookstore-search" className="visually-hidden">
              Search bookstore
            </label>
            <input
              id="bookstore-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search titles, themes, or topics..."
              className="w-full bg-white border border-[#20201E]/18 pl-10 pr-4 py-2.5 text-sm text-[#20201E] placeholder:text-[#77736D] focus:border-[#A66B4B] focus:outline-none"
            />
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-3 lg:ml-auto">
            <div className="flex items-center gap-2 text-xs text-[#5C5852]">
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <label htmlFor="format-filter" className="visually-hidden">
                Filter by format
              </label>
              <select
                id="format-filter"
                value={selectedFormat}
                onChange={(e) => {
                  setSelectedFormat(e.target.value);
                  setPage(1);
                }}
                className="bg-white border border-[#20201E]/18 px-3 py-2.5 text-xs text-[#20201E] focus:border-[#A66B4B] focus:outline-none"
              >
                <option value="all">All Formats</option>
                <option value="paperback">Paperback</option>
                <option value="hardcover">Hardcover</option>
                <option value="ebook">Digital / Ebook</option>
                <option value="audiobook">Audiobook</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2 border border-[#20201E]/18 bg-white px-3.5 py-2.5 text-xs text-[#20201E] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyFeatured}
                onChange={(e) => {
                  setOnlyFeatured(e.target.checked);
                  setPage(1);
                }}
                className="accent-[#A66B4B]"
              />
              <span>Featured only</span>
            </label>

            <div>
              <label htmlFor="sort-books" className="visually-hidden">
                Sort books
              </label>
              <select
                id="sort-books"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-white border border-[#20201E]/18 px-3 py-2.5 text-xs text-[#20201E] focus:border-[#A66B4B] focus:outline-none"
              >
                <option value="curated">Sort: Curated Order</option>
                <option value="newest">Sort: Newest Releases</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="title">Title: A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Dynamic Genre Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedGenre("all");
              setPage(1);
            }}
            className={`px-4 py-1.5 text-xs uppercase tracking-[0.14em] transition-colors border ${
              selectedGenre === "all"
                ? "bg-[#20201E] text-[#F8F6F1] border-[#20201E]"
                : "bg-transparent text-[#5C5852] border-[#20201E]/18 hover:border-[#20201E]"
            }`}
          >
            All Genres ({books.length})
          </button>
          {genres.map((g) => {
            const count = books.filter((b) => b.genreId === g.id).length;
            const active = selectedGenre === g.slug;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setSelectedGenre(g.slug);
                  setPage(1);
                }}
                className={`px-4 py-1.5 text-xs uppercase tracking-[0.14em] transition-colors border ${
                  active
                    ? "bg-[#20201E] text-[#F8F6F1] border-[#20201E]"
                    : "bg-transparent text-[#5C5852] border-[#20201E]/18 hover:border-[#20201E]"
                }`}
              >
                {g.name} ({count})
              </button>
            );
          })}
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-1 inline-flex items-center gap-1 text-xs text-[#A66B4B] hover:text-[#20201E] px-2 py-1.5"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[#77736D]">
        <p>
          Showing <span className="text-[#20201E] font-medium">{paginated.length}</span>{" "}
          of <span className="text-[#20201E] font-medium">{filtered.length}</span>{" "}
          {filtered.length === 1 ? "edition" : "editions"}
        </p>
      </div>

      {/* Grid */}
      {paginated.length === 0 ? (
        <div className="border border-[#20201E]/12 bg-[#EFEBE3]/50 py-20 px-6 text-center">
          <p className="font-serif text-3xl text-[#20201E]">
            No editions match this selection.
          </p>
          <p className="mt-3 text-sm text-[#5C5852] max-w-md mx-auto">
            Try clearing your search or choosing another shelf—new books across genres are added directly through the publishing dashboard.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 bg-[#20201E] text-[#F8F6F1] px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors"
          >
            View All Books
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
          {paginated.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              genre={genres.find((g) => g.id === book.genreId)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="flex items-center justify-center gap-2 pt-8 border-t border-[#20201E]/10"
        >
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 text-xs uppercase tracking-[0.14em] border border-[#20201E]/20 disabled:opacity-35 hover:bg-[#EFEBE3] transition-colors"
          >
            Previous
          </button>
          {Array.from({ length: totalPages }).map((_, idx) => {
            const num = idx + 1;
            return (
              <button
                key={num}
                type="button"
                aria-current={num === currentPage ? "page" : undefined}
                onClick={() => setPage(num)}
                className={`w-9 h-9 text-xs tabular-nums border transition-colors ${
                  num === currentPage
                    ? "bg-[#20201E] text-[#F8F6F1] border-[#20201E]"
                    : "border-[#20201E]/20 hover:bg-[#EFEBE3]"
                }`}
              >
                {num}
              </button>
            );
          })}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 text-xs uppercase tracking-[0.14em] border border-[#20201E]/20 disabled:opacity-35 hover:bg-[#EFEBE3] transition-colors"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
