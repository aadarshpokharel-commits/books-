import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { saveJournalPost } from "@/lib/db";
import { slugify } from "@/lib/format";
import { JournalPost } from "@/types/store";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as Partial<JournalPost>;
  if (!body.title?.trim()) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }
  const post = await saveJournalPost({
    id: body.id || "",
    slug: slugify(body.slug || body.title),
    title: body.title.trim(),
    excerpt: body.excerpt?.trim() || "",
    content: body.content?.trim() || "",
    coverImageUrl: body.coverImageUrl?.trim() || "",
    author: body.author?.trim() || "Author's Edition",
    category: body.category?.trim() || "Reflections",
    readingTimeMinutes: Math.max(
      1,
      Number(body.readingTimeMinutes) ||
        Math.ceil((body.content || "").split(/\s+/).length / 200)
    ),
    featured: Boolean(body.featured),
    status: body.status || "published",
    seoTitle: body.seoTitle?.trim() || undefined,
    seoDescription: body.seoDescription?.trim() || undefined,
    publishedAt: body.publishedAt || new Date().toISOString(),
    createdAt: body.createdAt || "",
    updatedAt: "",
  });
  return NextResponse.json({ ok: true, post });
}
