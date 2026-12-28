import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, customer: null });
  }
  return NextResponse.json({ authenticated: true, customer: session });
}
