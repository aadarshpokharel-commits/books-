import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { updateOrderRecord } from "@/lib/db";
import { recordAuditLog } from "@/lib/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTrustedSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request blocked." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const patch = await req.json();
  const updated = await updateOrderRecord(id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  await recordAuditLog({
    actorId: session.userId ?? null,
    actorEmail: session.email,
    action: "order_updated",
    resource: `order:${updated.orderNumber}`,
    metadata: {
      paymentStatus: updated.paymentStatus,
      fulfillmentStatus: updated.fulfillmentStatus,
    },
    ipAddress: getRequestClientIp(req.headers),
  });
  return NextResponse.json({ ok: true, order: updated });
}
