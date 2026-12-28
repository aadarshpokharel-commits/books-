import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { addReview } from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  if (!body.reviewerName?.trim() || !body.comment?.trim()) {
    return NextResponse.json(
      { error: "Reviewer name and comment are required." },
      { status: 400 }
    );
  }
  const review = await addReview({
    bookId: body.bookId || null,
    bookTitle: body.bookTitle || undefined,
    reviewerName: body.reviewerName.trim(),
    rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
    title: body.title?.trim() || "",
    comment: body.comment.trim(),
    verifiedPurchase: Boolean(body.verifiedPurchase),
    featuredOnHome: Boolean(body.featuredOnHome),
    status: "approved",
  });
  return NextResponse.json({ ok: true, review });
}
