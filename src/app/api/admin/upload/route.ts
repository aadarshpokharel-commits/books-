import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getAdminSession, isTrustedSameOrigin } from "@/lib/auth";
import { getEbooksBaseDir, getUploadsBaseDir } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { isKvConfigured, kvSetJson } from "@/lib/kv";

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const EBOOK_EXTS = new Set([".pdf", ".epub", ".txt"]);
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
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

    // 1. Supabase Storage when configured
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

    // 2. Vercel Serverless + Upstash Redis mode: store images persistently via Redis media endpoint
    if (IS_SERVERLESS && kind === "image" && isKvConfigured()) {
      if (file.size > 1.5 * 1024 * 1024) {
        return NextResponse.json(
          {
            error:
              "Image exceeds 1.5MB limit for Redis storage. Compress the image (under 1.5MB) or connect Vercel Blob / external image URL.",
          },
          { status: 400 }
        );
      }
      const id = safeFileName;
      const mime =
        file.type ||
        (origExt === ".png"
          ? "image/png"
          : origExt === ".webp"
          ? "image/webp"
          : "image/jpeg");
      await kvSetJson(`ae:media:${id}`, {
        mime,
        base64: bytes.toString("base64"),
      });
      return NextResponse.json({
        ok: true,
        path: id,
        url: `/api/media/${id}`,
      });
    }

    // 3. Local development disk storage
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
