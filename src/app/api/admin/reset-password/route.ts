import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Password reset requires Supabase Auth. Update ADMIN_PASSWORD in .env.local for local dev.",
      },
      { status: 503 }
    );
  }

  const { password } = await req.json();
  if (!password || String(password).length < 12) {
    return NextResponse.json(
      { error: "New password must be at least 12 characters long." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Recovery session expired or invalid. Request a new link." },
      { status: 401 }
    );
  }

  const { error } = await supabase.auth.updateUser({ password: String(password) });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: user.id,
    actorEmail: user.email || "unknown",
    action: "password_reset_completed",
    resource: "admin_auth",
    ipAddress: getRequestClientIp(req.headers),
  });

  return NextResponse.json({ ok: true });
}
