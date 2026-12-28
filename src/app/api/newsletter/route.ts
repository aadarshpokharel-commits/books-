import { NextRequest, NextResponse } from "next/server";
import { newsletterSchema } from "@/lib/validation";
import { addNewsletterSubscriber } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email." },
        { status: 400 }
      );
    }
    const result = await addNewsletterSubscriber(
      parsed.data.email,
      parsed.data.name
    );
    return NextResponse.json({
      ok: true,
      alreadyExists: result.alreadyExists,
      message: result.alreadyExists
        ? "You are already on our reader list."
        : "Welcome to Author's Edition. You are subscribed.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process subscription." },
      { status: 500 }
    );
  }
}
