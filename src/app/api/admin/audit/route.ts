import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getAuditLogs } from "@/lib/audit";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const logs = await getAuditLogs(80);
  return NextResponse.json({ logs });
}
