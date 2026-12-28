import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicStoreData } from "@/lib/db";
import { getBookPriceRange } from "@/lib/format";
import { BookDetailClient } from "@/components/books/BookDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { books, siteSettings } = await getPublicStoreData();
  const book = books.find((b) => b.slug === slug);
  if (!book) return { title: "Book Not Found" };

  return {
    title: book.title,
    description: book.shortDescription,
    openGraph: {
      title: `${book.title} — ${siteSettings.brandName}`,
      description: book.shortDescription,
      images: book.coverImageUrl
        ? [{ url: book.coverImageUrl, alt: book.title }]
        : [],
    },
  };
}

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { books, genres, reviews, siteSettings } = await getPublicStoreData();
  const book = books.find((b) => b.slug === slug);
  if (!book) notFound();

  const genre = genres.find((g) => g.id === book.genreId);
  const relatedBooks = books
    .filter((b) => b.id !== book.id)
    .sort((a, b) => {
      const aSame = a.genreId === book.genreId ? 1 : 0;
      const bSame = b.genreId === book.genreId ? 1 : 0;
      return bSame - aSame;
    });
  const bookReviews = reviews.filter((r) => r.bookId === book.id);
  const range = getBookPriceRange(book.formats);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: book.title,
    author: { "@type": "Person", name: book.author },
    isbn: book.isbn,
    description: book.shortDescription,
    publisher: { "@type": "Organization", name: book.publisher },
    inLanguage: book.language,
    numberOfPages: book.pages || undefined,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: siteSettings.currency,
      lowPrice: (range.min / 100).toFixed(2),
      highPrice: (range.max / 100).toFixed(2),
      offerCount: book.formats.filter((f) => f.isAvailable).length,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BookDetailClient
        book={book}
        genre={genre}
        relatedBooks={relatedBooks}
        allGenres={genres}
        reviews={bookReviews}
        currency={siteSettings.currency}
        currencySymbol={siteSettings.currencySymbol}
      />
    </>
  );
}
