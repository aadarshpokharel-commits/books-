import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublicStoreData } from "@/lib/db";
import { BookCard } from "@/components/books/BookCard";
import { Reveal, ImageMaskReveal } from "@/components/ui/Reveal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About the Author",
  description:
    "Biography, education, writing philosophy, published books, and background of the independent author behind Author's Edition.",
};

export default async function AboutPage() {
  const { siteSettings, books, genres } = await getPublicStoreData();
  const profile = siteSettings.authorProfile;
  const aboutPortrait =
    profile.profilePictureUrl || siteSettings.authorPortraitUrl;

  return (
    <div className="bg-[#F8F6F1] text-[#20201E]">
      {/* Hero Portrait & Bio */}
      <section className="py-16 sm:py-24 border-b border-[#20201E]/8">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5">
              <ImageMaskReveal className="relative sticky top-28">
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFEBE3]">
                  <img
                    src={aboutPortrait}
                    alt={siteSettings.authorName}
                    fetchPriority="high"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs uppercase tracking-[0.14em] text-[#77736D]">
                  {siteSettings.socialLinks.instagram && (
                    <a
                      href={siteSettings.socialLinks.instagram}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[#A66B4B] transition-colors"
                    >
                      Instagram
                    </a>
                  )}
                  {siteSettings.socialLinks.twitter && (
                    <a
                      href={siteSettings.socialLinks.twitter}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[#A66B4B] transition-colors"
                    >
                      X / Twitter
                    </a>
                  )}
                  {siteSettings.socialLinks.linkedin && (
                    <a
                      href={siteSettings.socialLinks.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[#A66B4B] transition-colors"
                    >
                      LinkedIn
                    </a>
                  )}
                  {siteSettings.socialLinks.goodreads && (
                    <a
                      href={siteSettings.socialLinks.goodreads}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[#A66B4B] transition-colors"
                    >
                      Goodreads
                    </a>
                  )}
                </div>
              </ImageMaskReveal>
            </div>

            <div className="lg:col-span-7 space-y-10">
              <Reveal>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-3">
                  {profile.role}
                </p>
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#20201E] tracking-tight leading-[1.06]">
                  {siteSettings.authorName}
                </h1>
              </Reveal>

              <Reveal delay={0.08} className="space-y-5 text-base sm:text-lg text-[#43403A] leading-[1.82]">
                {profile.fullBio.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </Reveal>

              {/* Writing Philosophy */}
              <Reveal
                delay={0.12}
                className="bg-[#EFEBE3] border-l-2 border-[#A66B4B] p-8 sm:p-10 space-y-3"
              >
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A66B4B]">
                  Writing Philosophy
                </p>
                <h2 className="font-serif text-3xl text-[#20201E]">
                  {profile.philosophyHeading}
                </h2>
                <p className="text-base text-[#4F4C46] leading-relaxed">
                  {profile.philosophyBody}
                </p>
              </Reveal>

              {/* Education */}
              <Reveal className="pt-4 border-t border-[#20201E]/10 space-y-5">
                <h2 className="font-serif text-3xl text-[#20201E]">
                  Education &amp; Background
                </h2>
                <div className="space-y-4">
                  {profile.education.map((edu, i) => (
                    <div
                      key={i}
                      className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#20201E]/8"
                    >
                      <div>
                        <p className="font-serif text-xl text-[#20201E]">
                          {edu.degree}
                        </p>
                        <p className="text-sm text-[#77736D] mt-0.5">
                          {edu.institution}
                        </p>
                        <p className="text-sm text-[#5C5852] mt-2 leading-relaxed">
                          {edu.note}
                        </p>
                      </div>
                      <span className="text-xs uppercase tracking-[0.16em] text-[#A66B4B] shrink-0">
                        {edu.period}
                      </span>
                    </div>
                  ))}
                </div>
              </Reveal>

              {/* Milestones & Achievements */}
              <Reveal className="pt-4 space-y-5">
                <h2 className="font-serif text-3xl text-[#20201E]">
                  Milestones &amp; Publishing
                </h2>
                <ul className="divide-y divide-[#20201E]/10">
                  {profile.achievements.map((item, i) => (
                    <li key={i} className="py-4 flex gap-6">
                      <span className="font-serif text-xl text-[#B59A72] tabular-nums shrink-0 w-14">
                        {item.year}
                      </span>
                      <div>
                        <p className="font-medium text-[#20201E]">{item.title}</p>
                        <p className="text-sm text-[#5C5852] mt-1">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>

              {/* Media Appearances */}
              {profile.mediaAppearances.length > 0 && (
                <Reveal className="pt-4 space-y-5">
                  <h2 className="font-serif text-3xl text-[#20201E]">
                    Media &amp; Conversations
                  </h2>
                  <ul className="space-y-3">
                    {profile.mediaAppearances.map((m, i) => (
                      <li
                        key={i}
                        className="p-5 border border-[#20201E]/10 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.16em] text-[#A66B4B]">
                            {m.outlet}
                          </p>
                          <p className="font-serif text-lg text-[#20201E] mt-0.5">
                            {m.title}
                          </p>
                        </div>
                        <span className="text-xs text-[#77736D] tabular-nums">
                          {m.year}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              )}

              <div className="pt-4 flex flex-wrap gap-4">
                <Link
                  href="/books"
                  className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-8 py-3.5 text-xs uppercase tracking-[0.18em] hover:bg-[#A66B4B] transition-colors"
                >
                  Explore Books
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 border border-[#20201E]/25 px-8 py-3.5 text-xs uppercase tracking-[0.18em] text-[#20201E] hover:bg-[#EFEBE3] transition-colors"
                >
                  Get in Touch
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Published Books Shelf */}
      <section className="py-20 sm:py-24 bg-[#EFEBE3]/65">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="flex items-end justify-between gap-4 mb-12">
            <h2 className="font-serif text-3xl sm:text-5xl text-[#20201E]">
              Published Works
            </h2>
            <Link
              href="/books"
              className="text-xs uppercase tracking-[0.16em] text-[#5C5852] hover:text-[#20201E]"
            >
              Visit Bookstore →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                genre={genres.find((g) => g.id === book.genreId)}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
