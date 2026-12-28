import { NextRequest, NextResponse } from "next/server";
import { isKvConfigured, kvGetJson } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9._-]+$/.test(id)) {
    return NextResponse.json({ error: "Invalid media ID." }, { status: 400 });
  }
  if (!isKvConfigured()) {
    return NextResponse.json({ error: "Media store unavailable." }, { status: 404 });
  }

  const record = await kvGetJson<{ mime: string; base64: string }>(`ae:media:${id}`);
  if (!record?.base64) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const buffer = Buffer.from(record.base64, "base64");
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": record.mime || "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
