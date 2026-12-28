import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { reorderGenres, saveGenre } from "@/lib/db";
import { slugify } from "@/lib/format";
import { Genre } from "@/types/store";

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as Partial<Genre>;
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "Genre name is required." }, { status: 400 });
  }
  const genre = await saveGenre({
    id: body.id || "",
    slug: slugify(body.slug || body.name),
    name: body.name.trim(),
    description: body.description?.trim() || "",
    imageUrl: body.imageUrl?.trim() || "",
    accentColor: body.accentColor || "#A66B4B",
    surfaceColor: body.surfaceColor || "#EFEBE3",
    sortOrder: Number(body.sortOrder ?? 10),
    isVisible: body.isVisible ?? true,
  });
  return NextResponse.json({ ok: true, genre });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { orderedIds } = (await req.json()) as { orderedIds: string[] };
  if (!Array.isArray(orderedIds)) {
    return NextResponse.json({ error: "Invalid order array." }, { status: 400 });
  }
  const genres = await reorderGenres(orderedIds);
  return NextResponse.json({ ok: true, genres });
}
