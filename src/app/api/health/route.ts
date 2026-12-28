import { NextResponse } from "next/server";
import { getPublicStoreData } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isKvConfigured, kvPing } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode = isSupabaseConfigured()
    ? "supabase"
    : isKvConfigured()
    ? "upstash-kv"
    : "local";

  try {
    const data = await getPublicStoreData();
    const kvConnected = mode === "upstash-kv" ? await kvPing() : undefined;
    return NextResponse.json({
      ok: true,
      mode,
      ...(kvConnected !== undefined ? { kvConnected } : {}),
      vercel: Boolean(process.env.VERCEL),
      booksCount: data.books.length,
      genresCount: data.genres.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode,
        vercel: Boolean(process.env.VERCEL),
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
