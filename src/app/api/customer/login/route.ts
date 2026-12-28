import { NextRequest, NextResponse } from "next/server";
import { authenticateCustomer, setCustomerSessionCookie } from "@/lib/customer-auth";
import { normalizeGmail, validateGmailMessage } from "@/lib/gmail";
import { getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLoginAttempt,
} from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const email = normalizeGmail(body.email || "");
    const password = String(body.password || "");

    const gmailErr = validateGmailMessage(email);
    if (gmailErr) {
      return NextResponse.json({ error: gmailErr }, { status: 400 });
    }
    if (!password) {
      return NextResponse.json(
        { error: "Please enter your password." },
        { status: 400 }
      );
    }

    const ip = getRequestClientIp(req.headers);
    const limitKey = `cust-login:${ip}:${email}`;
    const rate = checkLoginRateLimit(limitKey);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please try again in a few minutes." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const res = await authenticateCustomer({ email, password });
    if (!res.ok || !res.customer) {
      recordFailedLoginAttempt(limitKey);
      return NextResponse.json(
        { error: res.error || "Invalid Gmail or password." },
        { status: 401 }
      );
    }

    clearLoginRateLimit(limitKey);

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:" ||
      (process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false);

    await setCustomerSessionCookie(res.customer, isHttps);

    return NextResponse.json({
      ok: true,
      customer: {
        customerId: res.customer.id,
        fullName: res.customer.fullName,
        email: res.customer.email,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in. Please try again." },
      { status: 500 }
    );
  }
}
