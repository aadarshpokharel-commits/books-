import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getPublicStoreData } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { journalPosts } = await getPublicStoreData();
  const post = journalPosts.find((p) => p.slug === slug);
  if (!post) return { title: "Essay Not Found" };
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images: post.coverImageUrl ? [{ url: post.coverImageUrl }] : [],
    },
  };
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { journalPosts } = await getPublicStoreData();
  const post = journalPosts.find((p) => p.slug === slug);
  if (!post) notFound();

  const related = journalPosts.filter((p) => p.id !== post.id).slice(0, 2);

  return (
    <article className="bg-[#F8F6F1] py-14 sm:py-20">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <Link
          href="/journal"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#77736D] hover:text-[#20201E] mb-10"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Journal
        </Link>

        <header className="space-y-5 mb-10">
          <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-[#77736D]">
            <span className="text-[#A66B4B] font-medium">{post.category}</span>
            <span>·</span>
            <span>{formatDate(post.publishedAt)}</span>
            <span>·</span>
            <span>{post.readingTimeMinutes} min read</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#20201E] leading-[1.1] tracking-tight text-balance">
            {post.title}
          </h1>
          <p className="font-serif italic text-xl text-[#5C5852] leading-relaxed">
            {post.excerpt}
          </p>
          <p className="text-xs uppercase tracking-[0.16em] text-[#77736D] pt-2">
            Written by <span className="text-[#20201E]">{post.author}</span>
          </p>
        </header>

        {post.coverImageUrl && (
          <figure className="mb-12">
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#EFEBE3]">
              <img
                src={post.coverImageUrl}
                alt={post.title}
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
          </figure>
        )}

        <div className="editorial-prose">
          {post.content.split("\n\n").map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {/* Related Essays */}
        {related.length > 0 && (
          <aside className="mt-20 pt-12 border-t border-[#20201E]/12">
            <h2 className="font-serif text-2xl sm:text-3xl text-[#20201E] mb-8">
              Continue Reading
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/journal/${item.slug}`}
                  className="group border border-[#20201E]/10 bg-[#EFEBE3]/50 p-6 space-y-2 hover:bg-[#EFEBE3] transition-colors"
                >
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#A66B4B]">
                    {item.category}
                  </p>
                  <h3 className="font-serif text-xl text-[#20201E] group-hover:text-[#A66B4B] transition-colors">
                    {item.title}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs text-[#77736D] pt-1">
                    Read essay <ArrowRight className="w-3 h-3" />
                  </span>
                </Link>
              ))}
            </div>
          </aside>
        )}
      </div>
    </article>
  );
}
