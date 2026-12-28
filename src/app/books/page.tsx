import type { Metadata } from "next";
import { getPublicStoreData } from "@/lib/db";
import { BookstoreClient } from "@/components/books/BookstoreClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bookstore",
  description:
    "Browse independent books across psychology, relationships, mythology, fiction, and contemporary literature.",
};

export default async function BookstorePage({
  searchParams,
}: {
  searchParams: Promise<{ genre?: string; q?: string }>;
}) {
  const params = await searchParams;
  const { books, genres } = await getPublicStoreData();

  return (
    <div className="bg-[#F8F6F1] min-h-screen py-14 sm:py-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <header className="max-w-2xl mb-12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-3">
            Independent Bookstore
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#20201E] tracking-tight leading-[1.08]">
            The Bookshelf
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#5C5852] leading-relaxed">
            Every edition is designed to carry its own visual identity while remaining part of one cohesive literary house.
          </p>
        </header>

        <BookstoreClient
          books={books}
          genres={genres}
          initialGenre={params.genre || "all"}
          initialQuery={params.q || ""}
        />
      </div>
    </div>
  );
}
