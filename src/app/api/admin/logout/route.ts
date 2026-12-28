import { NextRequest, NextResponse } from "next/server";
import { clearAdminSession, getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const email = await clearAdminSession();
  await recordAuditLog({
    actorEmail: email || "unknown",
    action: "logout",
    resource: "admin_auth",
    ipAddress: getRequestClientIp(req.headers),
  });
  return NextResponse.json({ ok: true });
}
