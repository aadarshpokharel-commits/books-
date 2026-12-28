import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkLoginRateLimit, recordFailedLoginAttempt } from "@/lib/rate-limit";
import { getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const ip = getRequestClientIp(req.headers);
  const { email } = await req.json();
  const normalized = String(email || "").trim().toLowerCase();

  if (!normalized || !normalized.includes("@")) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const limitKey = `recovery:${ip}:${normalized}`;
  const rate = checkLoginRateLimit(limitKey);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many recovery requests. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }
  recordFailedLoginAttempt(limitKey);

  await recordAuditLog({
    actorEmail: normalized,
    action: "password_recovery_requested",
    resource: "admin_auth",
    ipAddress: ip,
  });

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Password recovery emails require Supabase Auth to be configured. In local mode, update ADMIN_PASSWORD in .env.local and restart the server.",
        mode: "local",
      },
      { status: 503 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 503 }
    );
  }

  const origin =
    process.env.NEXT_PUBLIC_ADMIN_URL ||
    req.nextUrl.origin;
  const redirectTo = `${origin.replace(/\/$/, "")}/reset-password`;

  // Always return a generic non-enumerating confirmation message
  await supabase.auth.resetPasswordForEmail(normalized, { redirectTo }).catch(() => {});

  return NextResponse.json({
    ok: true,
    message:
      "If that email belongs to an authorized administrator account, a password recovery link has been dispatched.",
  });
}
