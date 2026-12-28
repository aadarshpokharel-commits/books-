import { NextRequest, NextResponse } from "next/server";
import { contactSchema } from "@/lib/validation";
import { addContactMessage } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message." },
        { status: 400 }
      );
    }
    const msg = await addContactMessage(parsed.data);
    return NextResponse.json({ ok: true, id: msg.id });
  } catch {
    return NextResponse.json(
      { error: "Unable to save your message." },
      { status: 500 }
    );
  }
}
