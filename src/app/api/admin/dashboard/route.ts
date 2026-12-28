import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getStoreSnapshot } from "@/lib/db";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const snapshot = await getStoreSnapshot();
  return NextResponse.json({ session, data: snapshot });
}
