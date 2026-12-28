import { NextRequest, NextResponse } from "next/server";
import { clearCustomerSessionCookie } from "@/lib/customer-auth";
import { isTrustedSameOrigin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  await clearCustomerSessionCookie();
  return NextResponse.json({ ok: true });
}
