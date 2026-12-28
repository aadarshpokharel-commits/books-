import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { saveBook } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { slugify } from "@/lib/format";
import { Book } from "@/types/store";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<Book>;
    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "Book title is required." },
        { status: 400 }
      );
    }
    const book: Book = {
      id: body.id || "",
      slug: slugify(body.slug || body.title),
      title: body.title.trim(),
      subtitle: body.subtitle?.trim() || "",
      author: body.author?.trim() || "Author's Edition",
      genreId: body.genreId || null,
      shortDescription: body.shortDescription?.trim() || "",
      fullDescription: body.fullDescription?.trim() || "",
      coverImageUrl: body.coverImageUrl?.trim() || "",
      coverHasTypography: Boolean(body.coverHasTypography),
      galleryImages: Array.isArray(body.galleryImages)
        ? body.galleryImages.filter(Boolean)
        : [],
      currency: body.currency || "USD",
      isbn: body.isbn?.trim() || undefined,
      pages: body.pages ? Number(body.pages) : null,
      language: body.language?.trim() || "English",
      publishedDate: body.publishedDate || undefined,
      publisher: body.publisher?.trim() || "Author's Edition Press",
      dimensions: body.dimensions?.trim() || undefined,
      weight: body.weight?.trim() || undefined,
      keyThemes: Array.isArray(body.keyThemes)
        ? body.keyThemes.map((t) => t.trim()).filter(Boolean)
        : [],
      whatToExpect: Array.isArray(body.whatToExpect)
        ? body.whatToExpect.map((t) => t.trim()).filter(Boolean)
        : [],
      featured: Boolean(body.featured),
      heroFeatured: Boolean(body.heroFeatured),
      status: body.status || "published",
      sortOrder: Number(body.sortOrder ?? 10),
      visualTheme: body.visualTheme || {
        mode: "light",
        accentColor: "#A66B4B",
        backgroundColor: "#F8F6F1",
        surfaceColor: "#EFEBE3",
        textColor: "#20201E",
        mutedTextColor: "#77736D",
        decorativeStyle: "minimal",
        layoutPreference: "editorial",
        spineColor: "#2B2927",
      },
      formats: Array.isArray(body.formats) ? body.formats : [],
      createdAt: body.createdAt || "",
      updatedAt: "",
    };

    const saved = await saveBook(book);
    await recordAuditLog({
      actorId: session.userId ?? null,
      actorEmail: session.email,
      action: body.id ? "book_updated" : "book_created",
      resource: `book:${saved.id}`,
      metadata: { title: saved.title },
      ipAddress: getRequestClientIp(req.headers),
    });
    return NextResponse.json({ ok: true, book: saved });
  } catch {
    return NextResponse.json(
      { error: "Unable to save book." },
      { status: 500 }
    );
  }
}
