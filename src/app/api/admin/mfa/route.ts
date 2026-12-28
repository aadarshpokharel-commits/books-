import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getAdminAccessState,
  getRequestClientIp,
  isTrustedSameOrigin,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const access = await getAdminAccessState();
  if (access.status !== "authenticated_admin" && access.status !== "mfa_required") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      supported: false,
      mode: "local",
      factors: [],
      message:
        "Two-Factor Authentication (TOTP) activates automatically once Supabase Auth is configured in .env.local.",
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ supported: false, factors: [] });
  }
  const { data } = await supabase.auth.mfa.listFactors();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  return NextResponse.json({
    supported: true,
    mode: "supabase",
    currentLevel: aal?.currentLevel ?? "aal1",
    nextLevel: aal?.nextLevel ?? "aal1",
    factors: (data?.totp ?? []).map((f) => ({
      id: f.id,
      friendlyName: f.friendly_name || "Authenticator App",
      status: f.status,
    })),
  });
}

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Connect Supabase Auth to enable TOTP Two-Factor Authentication." },
      { status: 503 }
    );
  }

  const access = await getAdminAccessState();
  if (access.status !== "authenticated_admin" && access.status !== "mfa_required") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable." }, { status: 503 });
  }

  const body = await req.json();
  const action = String(body.action || "");
  const ip = getRequestClientIp(req.headers);

  if (action === "enroll") {
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: String(body.friendlyName || "Author Authenticator"),
    });
    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Could not enroll authenticator factor." },
        { status: 400 }
      );
    }
    return NextResponse.json({
      ok: true,
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
      uri: data.totp.uri,
    });
  }

  if (action === "verify") {
    let factorId = String(body.factorId || "");
    const code = String(body.code || "").replace(/\s+/g, "");
    if (!code || code.length !== 6) {
      return NextResponse.json(
        { error: "Enter the 6-digit code from your authenticator app." },
        { status: 400 }
      );
    }

    if (!factorId) {
      const { data: list } = await supabase.auth.mfa.listFactors();
      const firstVerified = (list?.totp ?? []).find((f) => f.status === "verified");
      if (!firstVerified) {
        return NextResponse.json({ error: "No TOTP factor found." }, { status: 400 });
      }
      factorId = firstVerified.id;
    }

    const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
      factorId,
    });
    if (chErr || !challenge) {
      return NextResponse.json(
        { error: chErr?.message || "Challenge failed." },
        { status: 400 }
      );
    }

    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code,
    });
    if (verErr) {
      await recordAuditLog({
        actorEmail:
          access.status === "authenticated_admin"
            ? access.session.email
            : access.email,
        action: "mfa_verify_failed",
        resource: "admin_auth",
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Invalid verification code." },
        { status: 401 }
      );
    }

    await recordAuditLog({
      actorEmail:
        access.status === "authenticated_admin"
          ? access.session.email
          : access.email,
      action: "mfa_verified",
      resource: "admin_auth",
      ipAddress: ip,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid MFA action." }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const access = await getAdminAccessState();
  if (access.status !== "authenticated_admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }
  const { searchParams } = new URL(req.url);
  const factorId = searchParams.get("factorId");
  if (!factorId) {
    return NextResponse.json({ error: "factorId is required." }, { status: 400 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable." }, { status: 503 });
  }
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  await recordAuditLog({
    actorId: access.session.userId,
    actorEmail: access.session.email,
    action: "mfa_unenrolled",
    resource: "admin_auth",
    ipAddress: getRequestClientIp(req.headers),
  });
  return NextResponse.json({ ok: true });
}
