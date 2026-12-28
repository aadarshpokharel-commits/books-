import { NextRequest, NextResponse } from "next/server";
import { registerCustomer, setCustomerSessionCookie } from "@/lib/customer-auth";
import { normalizeGmail, validateGmailMessage } from "@/lib/gmail";
import { getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { checkLoginRateLimit, recordFailedLoginAttempt } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const email = normalizeGmail(body.email || "");
    const password = String(body.password || "");

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    const gmailErr = validateGmailMessage(email);
    if (gmailErr) {
      return NextResponse.json({ error: gmailErr }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const ip = getRequestClientIp(req.headers);
    const limitKey = `cust-reg:${ip}`;
    const rate = checkLoginRateLimit(limitKey);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many signup attempts. Please wait and try again." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }
    recordFailedLoginAttempt(limitKey);

    const res = await registerCustomer({ fullName, email, password });
    if (!res.ok || !res.customer) {
      return NextResponse.json(
        { error: res.error || "Could not create account." },
        { status: 409 }
      );
    }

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
      { error: "Unable to create account. Please try again." },
      { status: 500 }
    );
  }
}
