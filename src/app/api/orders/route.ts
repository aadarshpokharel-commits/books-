import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { checkoutSchema } from "@/lib/validation";
import { createOrderRecord, findOrderByIdOrNumber, getStoreSnapshot } from "@/lib/db";
import { generateOrderNumber } from "@/lib/format";
import { isRazorpayConfigured, isStripeConfigured } from "@/lib/supabase/config";
import { getCustomerSession } from "@/lib/customer-auth";
import { isValidGmail } from "@/lib/gmail";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { Order, OrderItem } from "@/types/store";

export async function POST(req: NextRequest) {
  try {
    // STRICT SERVER-SIDE GATE: Customers must be signed in with a valid Gmail to order
    const customerSession = await getCustomerSession();
    if (!customerSession) {
      return NextResponse.json(
        {
          error: "Please sign in with a valid Gmail account before placing an order.",
          requiresAuth: true,
        },
        { status: 401 }
      );
    }

    if (!isValidGmail(customerSession.email)) {
      return NextResponse.json(
        { error: "Only valid @gmail.com accounts can place orders." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse({
      ...body,
      customerEmail: customerSession.email,
      customerName: body.customerName || customerSession.fullName,
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your order details." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const snap = await getStoreSnapshot();

    // Server-side line-item pricing, availability & inventory verification
    const orderItems: OrderItem[] = [];
    let hasPhysical = false;

    for (const reqItem of data.items) {
      const book = snap.books.find(
        (b) => b.id === reqItem.bookId && b.status === "published"
      );
      if (!book) {
        return NextResponse.json(
          { error: "One of the selected books is no longer available." },
          { status: 400 }
        );
      }
      const format = book.formats.find(
        (f) => f.id === reqItem.formatId && f.isAvailable
      );
      if (!format) {
        return NextResponse.json(
          { error: `Selected format for “${book.title}” is unavailable.` },
          { status: 400 }
        );
      }

      const qty = format.isDigital ? 1 : reqItem.quantity;
      if (!format.isDigital) {
        hasPhysical = true;
        if (format.inventoryCount < qty) {
          return NextResponse.json(
            {
              error: `Only ${format.inventoryCount} copy/copies remaining for “${book.title}” (${format.label}).`,
            },
            { status: 409 }
          );
        }
      }

      orderItems.push({
        id: `oi-${crypto.randomUUID().slice(0, 8)}`,
        bookId: book.id,
        formatId: format.id,
        bookTitle: book.title,
        bookSlug: book.slug,
        formatLabel: format.label,
        formatType: format.formatType,
        isDigital: format.isDigital,
        coverImageUrl: book.coverImageUrl,
        unitPrice: format.price,
        quantity: qty,
        lineTotal: format.price * qty,
      });
    }

    // Require shipping address only for physical items
    if (
      hasPhysical &&
      (!data.addressLine1.trim() || !data.city.trim() || !data.country.trim())
    ) {
      return NextResponse.json(
        { error: "Please provide a complete shipping address for physical editions." },
        { status: 400 }
      );
    }

    // Verify shipping method & compute fee on server
    let shippingFee = 0;
    let shippingMethodLabel = "Digital Delivery (No Shipping)";
    if (hasPhysical) {
      const shippingOption = snap.siteSettings.shippingMethods.find(
        (s) => s.id === data.shippingMethod && s.enabled
      );
      if (!shippingOption) {
        return NextResponse.json(
          { error: "Selected shipping method is unavailable." },
          { status: 400 }
        );
      }
      shippingFee = shippingOption.fee;
      shippingMethodLabel = shippingOption.label;
    }

    // Verify payment method against server configuration (NEVER fabricate payment success)
    const payMethod = snap.siteSettings.paymentMethods.find(
      (p) => p.id === data.paymentMethod
    );
    if (!payMethod || !payMethod.enabled) {
      return NextResponse.json(
        { error: "Selected payment method is not currently enabled." },
        { status: 400 }
      );
    }
    if (data.paymentMethod === "stripe" && !isStripeConfigured()) {
      return NextResponse.json(
        {
          error:
            "Stripe gateway credentials are not configured on the server yet.",
        },
        { status: 400 }
      );
    }
    if (data.paymentMethod === "razorpay" && !isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Razorpay gateway credentials are not configured on the server yet.",
        },
        { status: 400 }
      );
    }

    if (data.paymentMethod === "cod" && !hasPhysical) {
      return NextResponse.json(
        {
          error:
            "Cash on Delivery is only available for orders containing physical books.",
        },
        { status: 400 }
      );
    }

    const subtotal = orderItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const total = subtotal + shippingFee;
    const now = new Date().toISOString();

    const order: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber: generateOrderNumber(),
      customerName: data.customerName || customerSession.fullName,
      customerEmail: customerSession.email.toLowerCase(),
      customerPhone: data.customerPhone,
      shippingAddress: hasPhysical
        ? {
            addressLine1: data.addressLine1,
            addressLine2: data.addressLine2 || undefined,
            city: data.city,
            state: data.state || undefined,
            postalCode: data.postalCode || "",
            country: data.country,
          }
        : null,
      shippingMethod: hasPhysical ? data.shippingMethod : "digital",
      shippingMethodLabel,
      shippingFee,
      subtotal,
      total,
      currency: snap.siteSettings.currency,
      paymentMethod: data.paymentMethod,
      // Offline methods stay awaiting verification / pending until server/admin confirms payment
      paymentStatus:
        data.paymentMethod === "bank_transfer"
          ? "awaiting_verification"
          : "pending",
      fulfillmentStatus: "unfulfilled",
      notes: data.notes || undefined,
      items: orderItems,
      digitalDownloads: [],
      createdAt: now,
      updatedAt: now,
    };

    const created = await createOrderRecord(order);

    const emailStatus = await sendOrderConfirmationEmail({
      order: created,
      brandName: snap.siteSettings.brandName,
      currencySymbol: snap.siteSettings.currencySymbol,
    });

    return NextResponse.json({
      ok: true,
      order: {
        id: created.id,
        orderNumber: created.orderNumber,
        customerEmail: created.customerEmail,
        total: created.total,
        currency: created.currency,
        paymentMethod: created.paymentMethod,
        paymentStatus: created.paymentStatus,
      },
      emailDelivery: emailStatus,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to create order. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("orderNumber");
  const email = searchParams.get("email");
  if (!orderNumber || !email) {
    return NextResponse.json(
      { error: "Order number and email address are required." },
      { status: 400 }
    );
  }
  const order = await findOrderByIdOrNumber(orderNumber, email);
  if (!order) {
    return NextResponse.json(
      { error: "No matching order found for that order number and email." },
      { status: 404 }
    );
  }
  return NextResponse.json({ order });
}
