import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { saveSiteSettings } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";
import { SiteSettings } from "@/types/store";

export async function PUT(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const settings = (await req.json()) as SiteSettings;
  if (!settings.brandName?.trim()) {
    return NextResponse.json(
      { error: "Brand name is required." },
      { status: 400 }
    );
  }
  const saved = await saveSiteSettings(settings);
  await recordAuditLog({
    actorId: session.userId ?? null,
    actorEmail: session.email,
    action: "settings_updated",
    resource: "site_settings",
    ipAddress: getRequestClientIp(req.headers),
  });
  return NextResponse.json({ ok: true, siteSettings: saved });
}
