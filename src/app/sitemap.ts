import type { MetadataRoute } from "next";
import { getPublicStoreData } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const { books, journalPosts } = await getPublicStoreData();

  const staticRoutes = [
    "",
    "/books",
    "/about",
    "/journal",
    "/contact",
    "/privacy",
    "/terms",
    "/shipping",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const bookRoutes = books.map((book) => ({
    url: `${baseUrl}/books/${book.slug}`,
    lastModified: new Date(book.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const postRoutes = journalPosts.map((post) => ({
    url: `${baseUrl}/journal/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...bookRoutes, ...postRoutes];
}
