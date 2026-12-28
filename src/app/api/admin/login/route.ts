import { NextRequest, NextResponse } from "next/server";
import {
  getRequestClientIp,
  isTrustedSameOrigin,
  verifyAndCreateAdminSession,
} from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLoginAttempt,
} from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }

  const ip = getRequestClientIp(req.headers);

  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const limitKey = `login:${ip}:${email}`;
    const rate = checkLoginRateLimit(limitKey);
    if (!rate.allowed) {
      await recordAuditLog({
        actorEmail: email,
        action: "login_rate_limited",
        resource: "admin_auth",
        ipAddress: ip,
      });
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please wait ${Math.ceil(
            rate.retryAfterSeconds / 60
          )} minute(s) before trying again.`,
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
          },
        }
      );
    }

    const forwardedProto = req.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto === "https" ||
      req.nextUrl.protocol === "https:" ||
      (process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false);

    const result = await verifyAndCreateAdminSession(email, password, {
      secureCookie: isHttps,
    });

    if (result.unauthorizedRole) {
      await recordAuditLog({
        actorEmail: email,
        action: "login_unauthorized_role",
        resource: "admin_auth",
        ipAddress: ip,
      });
      return NextResponse.json(
        {
          error: result.error,
          unauthorizedRole: true,
        },
        { status: 403 }
      );
    }

    if (!result.ok) {
      recordFailedLoginAttempt(limitKey);
      await recordAuditLog({
        actorEmail: email,
        action: "login_failed",
        resource: "admin_auth",
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: result.error || "Invalid credentials." },
        { status: 401 }
      );
    }

    clearLoginRateLimit(limitKey);
    await recordAuditLog({
      actorId: result.userId ?? null,
      actorEmail: email,
      action: result.requiresMfa ? "login_mfa_challenged" : "login_success",
      resource: "admin_auth",
      ipAddress: ip,
    });

    return NextResponse.json({
      ok: true,
      mode: result.mode,
      requiresMfa: Boolean(result.requiresMfa),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process sign-in request." },
      { status: 500 }
    );
  }
}
