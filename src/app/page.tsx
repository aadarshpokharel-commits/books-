import { getPublicStoreData } from "@/lib/db";
import { HomepageClient } from "@/components/home/HomepageClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { books, genres, journalPosts, reviews, siteSettings } =
    await getPublicStoreData();

  return (
    <HomepageClient
      siteSettings={siteSettings}
      books={books}
      genres={genres}
      journalPosts={journalPosts}
      reviews={reviews}
    />
  );
}
