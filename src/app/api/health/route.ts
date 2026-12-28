import { NextResponse } from "next/server";
import { getPublicStoreData } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicStoreData();
    return NextResponse.json({
      ok: true,
      mode: isSupabaseConfigured() ? "supabase" : "local",
      vercel: Boolean(process.env.VERCEL),
      booksCount: data.books.length,
      genresCount: data.genres.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: isSupabaseConfigured() ? "supabase" : "local",
        vercel: Boolean(process.env.VERCEL),
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
