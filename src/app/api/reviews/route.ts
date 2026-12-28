import { NextRequest, NextResponse } from "next/server";
import { reviewSchema } from "@/lib/validation";
import { addReview, getStoreSnapshot } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review." },
        { status: 400 }
      );
    }
    const snap = await getStoreSnapshot();
    const book = snap.books.find((b) => b.id === parsed.data.bookId);
    if (!book) {
      return NextResponse.json({ error: "Book not found." }, { status: 404 });
    }
    const review = await addReview({
      bookId: book.id,
      bookTitle: book.title,
      reviewerName: parsed.data.reviewerName,
      reviewerEmail: parsed.data.reviewerEmail || undefined,
      rating: parsed.data.rating,
      title: parsed.data.title || "",
      comment: parsed.data.comment,
      verifiedPurchase: false,
      featuredOnHome: false,
      status: "pending",
    });
    return NextResponse.json({ ok: true, id: review.id, status: review.status });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit review." },
      { status: 500 }
    );
  }
}
