import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { deleteBookById, getStoreSnapshot, saveBook } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { Book } from "@/types/store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  try {
    const snap = await getStoreSnapshot();
    const existing = snap.books.find((b) => b.id === id);
    if (!existing) {
      return NextResponse.json({ error: "Book not found." }, { status: 404 });
    }
    const patch = (await req.json()) as Partial<Book>;

    const merged: Book = {
      ...existing,
      ...(patch.title !== undefined ? { title: String(patch.title).trim() } : {}),
      ...(patch.coverImageUrl !== undefined
        ? { coverImageUrl: String(patch.coverImageUrl).trim() }
        : {}),
      ...(patch.coverHasTypography !== undefined
        ? { coverHasTypography: Boolean(patch.coverHasTypography) }
        : {}),
      ...(patch.featured !== undefined ? { featured: Boolean(patch.featured) } : {}),
      ...(patch.heroFeatured !== undefined
        ? { heroFeatured: Boolean(patch.heroFeatured) }
        : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.sortOrder !== undefined ? { sortOrder: Number(patch.sortOrder) } : {}),
      ...(Array.isArray(patch.formats) ? { formats: patch.formats } : {}),
    };

    const saved = await saveBook(merged);
    await recordAuditLog({
      actorId: session.userId ?? null,
      actorEmail: session.email,
      action: patch.heroFeatured !== undefined ? "book_pin_updated" : "book_quick_updated",
      resource: `book:${saved.id}`,
      metadata: { title: saved.title, fields: Object.keys(patch) },
      ipAddress: getRequestClientIp(req.headers),
    });
    return NextResponse.json({ ok: true, book: saved });
  } catch {
    return NextResponse.json(
      { error: "Unable to update book." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  await deleteBookById(id);
  await recordAuditLog({
    actorId: session.userId ?? null,
    actorEmail: session.email,
    action: "book_deleted",
    resource: `book:${id}`,
    ipAddress: getRequestClientIp(req.headers),
  });
  return NextResponse.json({ ok: true });
}
