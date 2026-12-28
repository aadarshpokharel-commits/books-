import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { consumeDigitalDownloadToken, getEbooksBaseDir } from "@/lib/db";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json({ error: "Invalid token." }, { status: 400 });
  }

  const result = await consumeDigitalDownloadToken(token);
  if (!result.ok || !result.filePath) {
    return NextResponse.json(
      { error: result.error || "Download unavailable." },
      { status: 403 }
    );
  }

  // If Supabase Storage is configured, generate a short-lived signed URL from the private `ebooks` bucket
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      const { data, error } = await supabase.storage
        .from("ebooks")
        .createSignedUrl(result.filePath, 120);
      if (data?.signedUrl && !error) {
        return NextResponse.redirect(data.signedUrl);
      }
    }
  }

  // Local protected file streaming with path-traversal protection
  const baseDir = path.resolve(getEbooksBaseDir());
  const bundledDir = path.resolve(path.join(process.cwd(), "data", "ebooks"));
  let resolved = path.resolve(baseDir, result.filePath);
  if (!resolved.startsWith(baseDir) || !fs.existsSync(resolved)) {
    const fallback = path.resolve(bundledDir, result.filePath);
    if (fallback.startsWith(bundledDir) && fs.existsSync(fallback)) {
      resolved = fallback;
    } else {
      return NextResponse.json(
        {
          error:
            "Digital manuscript file is not uploaded yet. Please contact the author.",
        },
        { status: 404 }
      );
    }
  }

  const fileBuffer = fs.readFileSync(resolved);
  const safeName = (result.fileName || "edition.txt").replace(
    /[^a-zA-Z0-9._-]/g,
    "-"
  );
  const ext = path.extname(safeName).toLowerCase();
  const contentType =
    ext === ".pdf"
      ? "application/pdf"
      : ext === ".epub"
      ? "application/epub+zip"
      : "text/plain; charset=utf-8";

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "no-store",
    },
  });
}
