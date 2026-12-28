import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { markMessageRead } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const { isRead } = await req.json();
  await markMessageRead(id, Boolean(isRead));
  return NextResponse.json({ ok: true });
}
