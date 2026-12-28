import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getAdminSession } from "@/lib/auth";
import { getEbooksBaseDir, getUploadsBaseDir } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const EBOOK_EXTS = new Set([".pdf", ".epub", ".txt"]);

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") || "image"); // 'image' | 'ebook'

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const maxBytes = kind === "ebook" ? 40 * 1024 * 1024 : 8 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File exceeds maximum size (${kind === "ebook" ? "40MB" : "8MB"}).` },
        { status: 400 }
      );
    }

    const origExt = path.extname(file.name).toLowerCase();
    const allowed = kind === "ebook" ? EBOOK_EXTS : IMAGE_EXTS;
    if (!allowed.has(origExt)) {
      return NextResponse.json(
        {
          error:
            kind === "ebook"
              ? "Only .pdf, .epub, or .txt files are allowed."
              : "Only .jpg, .jpeg, .png, or .webp images are allowed.",
        },
        { status: 400 }
      );
    }

    const safeFileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${origExt}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    // Supabase Storage when configured
    if (isSupabaseConfigured()) {
      const supabase = createSupabaseAdminClient();
      if (supabase) {
        const bucket = kind === "ebook" ? "ebooks" : "media";
        const { error } = await supabase.storage
          .from(bucket)
          .upload(safeFileName, bytes, { contentType: file.type, upsert: true });
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 500 });
        }
        if (kind === "ebook") {
          return NextResponse.json({ ok: true, path: safeFileName, url: safeFileName });
        }
        const { data: publicUrl } = supabase.storage
          .from(bucket)
          .getPublicUrl(safeFileName);
        return NextResponse.json({ ok: true, path: safeFileName, url: publicUrl.publicUrl });
      }
    }

    // Local development storage
    if (kind === "ebook") {
      const dir = getEbooksBaseDir();
      fs.writeFileSync(path.join(dir, safeFileName), bytes);
      return NextResponse.json({ ok: true, path: safeFileName, url: safeFileName });
    } else {
      const dir = getUploadsBaseDir();
      fs.writeFileSync(path.join(dir, safeFileName), bytes);
      return NextResponse.json({
        ok: true,
        path: safeFileName,
        url: `/uploads/${safeFileName}`,
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Unable to process file upload." },
      { status: 500 }
    );
  }
}
