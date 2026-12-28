import { Order } from "@/types/store";
import { formatCurrency } from "./format";

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function getSenderAddress(brandName: string): string {
  const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
  return `${brandName} <${fromEmail}>`;
}

function getPublicSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

async function sendResendEmail(payload: {
  to: string;
  subject: string;
  html: string;
  brandName: string;
}): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      sent: false,
      skipped: true,
      error:
        "Email sending requires RESEND_API_KEY in Vercel Environment Variables. Download links remain safely available in the customer's Account page.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: getSenderAddress(payload.brandName),
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      return {
        sent: false,
        error: `Email provider returned HTTP ${res.status}: ${errBody.slice(0, 160)}`,
      };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Network error sending email.",
    };
  }
}

export async function sendOrderConfirmationEmail(params: {
  order: Order;
  brandName: string;
  currencySymbol: string;
}) {
  const { order, brandName, currencySymbol } = params;
  const siteUrl = getPublicSiteUrl();
  const itemsHtml = order.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:10px 0;border-bottom:1px solid #e4ded3;">${item.bookTitle} <span style="color:#77736d;">(${item.formatLabel} × ${item.quantity})</span></td>
          <td style="padding:10px 0;border-bottom:1px solid #e4ded3;text-align:right;">${formatCurrency(item.lineTotal, currencySymbol, order.currency)}</td>
        </tr>`
    )
    .join("");

  const html = `
    <div style="background:#F8F6F1;padding:32px;font-family:Georgia,serif;color:#20201E;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4ded3;padding:32px;">
        <p style="font-family:sans-serif;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#A66B4B;margin:0 0 8px;">${brandName}</p>
        <h1 style="margin:0 0 12px;font-size:28px;font-weight:500;">Thank you, ${order.customerName.split(" ")[0]}.</h1>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;color:#4f4c46;">
          Your order <strong>${order.orderNumber}</strong> has been recorded. Once payment is verified, digital book editions will be delivered directly to this Gmail address (<strong>${order.customerEmail}</strong>) and unlocked inside your Reader Account.
        </p>
        <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:13px;margin:20px 0;">
          ${itemsHtml}
          <tr>
            <td style="padding:12px 0;font-weight:600;">Total</td>
            <td style="padding:12px 0;text-align:right;font-weight:600;">${formatCurrency(order.total, currencySymbol, order.currency)}</td>
          </tr>
        </table>
        <a href="${siteUrl}/account" style="display:inline-block;background:#20201E;color:#F8F6F1;text-decoration:none;padding:12px 24px;font-family:sans-serif;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;">View Order in Reader Account</a>
      </div>
    </div>
  `;

  return sendResendEmail({
    to: order.customerEmail,
    subject: `Order ${order.orderNumber} received — ${brandName}`,
    html,
    brandName,
  });
}

export async function sendBookDeliveryEmail(params: {
  order: Order;
  brandName: string;
}) {
  const { order, brandName } = params;
  const siteUrl = getPublicSiteUrl();
  const downloadsHtml =
    order.digitalDownloads.length > 0
      ? order.digitalDownloads
          .map(
            (dl) =>
              `<div style="padding:14px;background:#EFEBE3;margin-bottom:10px;">
                <p style="margin:0 0 8px;font-size:16px;font-weight:500;">${dl.bookTitle || "Digital Edition"}</p>
                <a href="${siteUrl}/api/downloads/${dl.token}" style="display:inline-block;background:#A66B4B;color:#F8F6F1;text-decoration:none;padding:10px 18px;font-family:sans-serif;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;">Download Book</a>
                <p style="margin:8px 0 0;font-family:sans-serif;font-size:11px;color:#77736d;">Up to ${dl.maxDownloads} downloads · Expires in 30 days</p>
              </div>`
          )
          .join("")
      : `<p style="font-family:sans-serif;font-size:13px;color:#5C5852;">Your physical book order is confirmed and preparing for dispatch. Check your Reader Account for tracking updates.</p>`;

  const html = `
    <div style="background:#F8F6F1;padding:32px;font-family:Georgia,serif;color:#20201E;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4ded3;padding:32px;">
        <p style="font-family:sans-serif;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#A66B4B;margin:0 0 8px;">${brandName} · Verified Delivery</p>
        <h1 style="margin:0 0 12px;font-size:28px;font-weight:500;">Your book is ready.</h1>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;color:#4f4c46;">
          Payment for order <strong>${order.orderNumber}</strong> has been verified.
        </p>
        <div style="margin:20px 0;">${downloadsHtml}</div>
        <a href="${siteUrl}/account" style="display:inline-block;background:#20201E;color:#F8F6F1;text-decoration:none;padding:12px 24px;font-family:sans-serif;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;">Open Reader Library</a>
      </div>
    </div>
  `;

  return sendResendEmail({
    to: order.customerEmail,
    subject: `Your book from ${brandName} is ready (Order ${order.orderNumber})`,
    html,
    brandName,
  });
}
