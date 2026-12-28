import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { getStoreSnapshot } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in with your Gmail account to view your orders." },
      { status: 401 }
    );
  }
  const snap = await getStoreSnapshot();
  const orders = snap.orders.filter(
    (o) => o.customerEmail.toLowerCase() === session.email.toLowerCase()
  );
  return NextResponse.json({ orders });
}
