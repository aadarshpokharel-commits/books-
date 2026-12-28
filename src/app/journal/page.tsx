import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { getPublicStoreData } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Journal",
  description:
    "Essays, reflections, writing craft notes, and thoughts on psychology, storytelling, and modern life.",
};

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const { journalPosts } = await getPublicStoreData();
  const categories = Array.from(new Set(journalPosts.map((p) => p.category)));
  const activeCategory = params.category || "all";
  const filtered =
    activeCategory === "all"
      ? journalPosts
      : journalPosts.filter(
          (p) => p.category.toLowerCase() === activeCategory.toLowerCase()
        );
  const leadPost = filtered[0];
  const restPosts = filtered.slice(1);

  return (
    <div className="bg-[#F8F6F1] min-h-screen py-14 sm:py-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <header className="max-w-2xl mb-12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-3">
            The Journal
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#20201E] tracking-tight leading-[1.08]">
            Beyond The Books
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#5C5852] leading-relaxed">
            Essays, quiet observations, research notebooks, and behind-the-scenes reflections from the desk.
          </p>
        </header>

        {/* Category filter bar */}
        <div className="flex flex-wrap gap-2 pb-10 mb-12 border-b border-[#20201E]/10">
          <Link
            href="/journal"
            className={`px-4 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors ${
              activeCategory === "all"
                ? "bg-[#20201E] text-[#F8F6F1] border-[#20201E]"
                : "border-[#20201E]/18 text-[#5C5852] hover:border-[#20201E]"
            }`}
          >
            All Essays
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/journal?category=${encodeURIComponent(cat)}`}
              className={`px-4 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors ${
                activeCategory.toLowerCase() === cat.toLowerCase()
                  ? "bg-[#20201E] text-[#F8F6F1] border-[#20201E]"
                  : "border-[#20201E]/18 text-[#5C5852] hover:border-[#20201E]"
              }`}
            >
              {cat}
            </Link>
          ))}
        </div>

        {/* Lead Essay */}
        {leadPost && (
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-20 group">
            <Link
              href={`/journal/${leadPost.slug}`}
              className="lg:col-span-7 aspect-[16/10] w-full overflow-hidden bg-[#EFEBE3] block"
            >
              {leadPost.coverImageUrl ? (
                <img
                  src={leadPost.coverImageUrl}
                  alt={leadPost.title}
                  fetchPriority="high"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-[#77736D]">
                  <BookOpen className="w-10 h-10 opacity-40" />
                </div>
              )}
            </Link>
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-[#77736D]">
                <span className="text-[#A66B4B]">{leadPost.category}</span>
                <span>·</span>
                <span>{formatDate(leadPost.publishedAt)}</span>
              </div>
              <Link href={`/journal/${leadPost.slug}`}>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#20201E] leading-[1.15] group-hover:text-[#A66B4B] transition-colors">
                  {leadPost.title}
                </h2>
              </Link>
              <p className="text-base text-[#5C5852] leading-relaxed">
                {leadPost.excerpt}
              </p>
              <p className="text-xs text-[#77736D]">
                By {leadPost.author} · {leadPost.readingTimeMinutes} min read
              </p>
              <Link
                href={`/journal/${leadPost.slug}`}
                className="inline-flex items-center gap-2 pt-2 text-xs uppercase tracking-[0.18em] font-medium text-[#20201E] hover:text-[#A66B4B] transition-colors nav-link-underline"
              >
                Read Essay
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </article>
        )}

        {/* Remaining Essays */}
        {restPosts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-9">
            {restPosts.map((post) => (
              <article key={post.id} className="group flex flex-col">
                <Link
                  href={`/journal/${post.slug}`}
                  className="block aspect-[16/10] overflow-hidden bg-[#EFEBE3] mb-5"
                >
                  {post.coverImageUrl && (
                    <img
                      src={post.coverImageUrl}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                </Link>
                <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-[#77736D] mb-2">
                  <span className="text-[#A66B4B]">{post.category}</span>
                  <span>·</span>
                  <span>{formatDate(post.publishedAt)}</span>
                </div>
                <Link href={`/journal/${post.slug}`}>
                  <h3 className="font-serif text-2xl text-[#20201E] leading-snug group-hover:text-[#A66B4B] transition-colors">
                    {post.title}
                  </h3>
                </Link>
                <p className="mt-2.5 text-sm text-[#5C5852] leading-relaxed line-clamp-3">
                  {post.excerpt}
                </p>
                <Link
                  href={`/journal/${post.slug}`}
                  className="mt-auto pt-4 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#20201E] hover:text-[#A66B4B]"
                >
                  Read · {post.readingTimeMinutes} min
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
