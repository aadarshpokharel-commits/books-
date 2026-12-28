import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getRequestClientIp, isTrustedSameOrigin } from "@/lib/auth";
import { getStoreSnapshot } from "@/lib/db";
import { sendBookDeliveryEmail } from "@/lib/email";
import { recordAuditLog } from "@/lib/audit";

export async function POST(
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
  const snap = await getStoreSnapshot();
  const order = snap.orders.find((o) => o.id === id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.paymentStatus !== "paid") {
    return NextResponse.json(
      { error: "Mark this order as Paid first before sending digital book delivery." },
      { status: 400 }
    );
  }

  const result = await sendBookDeliveryEmail({
    order,
    brandName: snap.siteSettings.brandName,
  });

  await recordAuditLog({
    actorId: session.userId ?? null,
    actorEmail: session.email,
    action: result.sent ? "book_email_delivered" : "book_email_skipped",
    resource: `order:${order.orderNumber}`,
    metadata: { recipient: order.customerEmail, sent: result.sent },
    ipAddress: getRequestClientIp(req.headers),
  });

  if (!result.sent) {
    return NextResponse.json(
      { ok: false, error: result.error, skipped: result.skipped },
      { status: result.skipped ? 503 : 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: `Book delivery email sent to ${order.customerEmail}.`,
  });
}
