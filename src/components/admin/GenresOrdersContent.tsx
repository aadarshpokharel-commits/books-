"use client";

import React, { useState } from "react";
import {
  Book,
  ContactMessage,
  Genre,
  JournalPost,
  NewsletterSubscriber,
  Order,
  Review,
  SiteSettings,
} from "@/types/store";
import { formatCurrency, formatDate, slugify } from "@/lib/format";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  ExternalLink,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";

async function uploadImageFile(file: File): Promise<string | null> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("kind", "image");
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  if (!res.ok) return null;
  const data = await res.json();
  return data.url || null;
}

// ---------------------------------------------------------------------------
// GENRES MANAGER
// ---------------------------------------------------------------------------
export function GenresManager({
  genres,
  onChanged,
  onNotify,
}: {
  genres: Genre[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<Genre | null>(null);
  const sorted = [...genres].sort((a, b) => a.sortOrder - b.sortOrder);

  const saveGenre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch("/api/admin/genres", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editing,
        slug: editing.slug || slugify(editing.name),
      }),
    });
    if (res.ok) {
      onNotify(`Saved genre “${editing.name}”.`);
      setEditing(null);
      await onChanged();
    }
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    const reordered = [...sorted];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(target, 0, item);
    await fetch("/api/admin/genres", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((g) => g.id) }),
    });
    onNotify("Updated category order.");
    await onChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl text-[#20201E]">Genres &amp; Shelves</h2>
          <p className="text-sm text-[#77736D]">
            Add, rename, upload imagery, hide, remove, or reorder categories dynamically.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: "",
              slug: "",
              name: "",
              description: "",
              imageUrl: "",
              accentColor: "#A66B4B",
              surfaceColor: "#EFEBE3",
              sortOrder: genres.length + 1,
              isVisible: true,
            })
          }
          className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-5 py-2.5 text-xs uppercase tracking-[0.16em]"
        >
          <Plus className="w-4 h-4" />
          Add Genre
        </button>
      </div>

      {editing && (
        <form
          onSubmit={saveGenre}
          className="bg-white border border-[#20201E]/15 p-6 space-y-4"
        >
          <h3 className="font-serif text-xl">
            {editing.id ? "Edit Genre" : "Create Genre"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="editorial-label">Name *</label>
              <input
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    name: e.target.value,
                    slug: editing.slug || slugify(e.target.value),
                  })
                }
                className="editorial-input"
              />
            </div>
            <div>
              <label className="editorial-label">Slug</label>
              <input
                value={editing.slug}
                onChange={(e) =>
                  setEditing({ ...editing, slug: slugify(e.target.value) })
                }
                className="editorial-input font-mono text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="editorial-label">Description</label>
              <input
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="editorial-input"
              />
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <input
                value={editing.imageUrl}
                onChange={(e) =>
                  setEditing({ ...editing, imageUrl: e.target.value })
                }
                placeholder="Category image URL (optional)"
                className="editorial-input flex-1"
              />
              <label className="inline-flex items-center gap-1.5 px-4 border border-[#20201E]/20 text-xs uppercase cursor-pointer hover:bg-[#EFEBE3]">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const url = await uploadImageFile(f);
                      if (url) setEditing({ ...editing, imageUrl: url });
                    }
                  }}
                />
              </label>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={editing.isVisible}
              onChange={(e) =>
                setEditing({ ...editing, isVisible: e.target.checked })
              }
              className="accent-[#A66B4B]"
            />
            Visible on storefront
          </label>
          <div className="flex gap-3">
            <button
              type="submit"
              className="bg-[#20201E] text-[#F8F6F1] px-5 py-2.5 text-xs uppercase tracking-[0.14em]"
            >
              Save Genre
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="border border-[#20201E]/20 px-5 py-2.5 text-xs uppercase tracking-[0.14em]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {sorted.map((g, idx) => (
          <div
            key={g.id}
            className="bg-white border border-[#20201E]/10 p-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="w-10 h-10 shrink-0 overflow-hidden border border-[#20201E]/10"
                style={{ backgroundColor: g.surfaceColor }}
              >
                {g.imageUrl && (
                  <img
                    src={g.imageUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-serif text-lg text-[#20201E]">{g.name}</p>
                <p className="text-xs text-[#77736D] truncate">
                  /{g.slug} {!g.isVisible && "· Hidden"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => move(idx, -1)}
                disabled={idx === 0}
                aria-label="Move up"
                className="p-2 border border-[#20201E]/15 disabled:opacity-30 hover:bg-[#EFEBE3]"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => move(idx, 1)}
                disabled={idx === sorted.length - 1}
                aria-label="Move down"
                className="p-2 border border-[#20201E]/15 disabled:opacity-30 hover:bg-[#EFEBE3]"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setEditing(g)}
                className="px-3 py-2 border border-[#20201E]/15 text-xs hover:bg-[#EFEBE3]"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(`Delete genre “${g.name}”?`)) return;
                  await fetch(`/api/admin/genres/${g.id}`, { method: "DELETE" });
                  onNotify(`Deleted “${g.name}”.`);
                  await onChanged();
                }}
                className="p-2 border border-[#20201E]/15 text-[#77736D] hover:text-[#9E2A2B]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ORDERS MANAGER
// ---------------------------------------------------------------------------
export function OrdersManager({
  orders,
  currency,
  currencySymbol,
  onChanged,
  onNotify,
}: {
  orders: Order[];
  currency: string;
  currencySymbol: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [trackingDraft, setTrackingDraft] = useState<Record<string, string>>({});

  const patchOrder = async (orderId: string, patch: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const json = await res.json();
      if (patch.paymentStatus === "paid") {
        onNotify(
          json.emailDelivery?.sent
            ? "Order marked Paid — book delivered to customer Gmail!"
            : "Order marked Paid — download links unlocked in customer Account. (Add RESEND_API_KEY in Vercel to auto-email Gmail.)"
        );
      } else {
        onNotify("Order updated.");
      }
      await onChanged();
    }
  };

  const sendToGmail = async (order: Order) => {
    const res = await fetch(`/api/admin/orders/${order.id}/deliver`, {
      method: "POST",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      onNotify(json.error || "Could not send email right now.");
      return;
    }
    onNotify(json.message || `Sent book to ${order.customerEmail}!`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl text-[#20201E]">Orders &amp; Fulfillment</h2>
        <p className="text-sm text-[#77736D]">
          Verify payments to release protected ebook downloads, assign tracking numbers, or cancel orders.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white border border-[#20201E]/10 p-12 text-center text-sm text-[#77736D]">
          No customer orders yet. Orders placed through <code>/checkout</code> appear here instantly.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-[#20201E]/12 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#20201E]/8 pb-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#20201E]">
                    {order.orderNumber}
                  </p>
                  <p className="text-sm text-[#4F4C46]">
                    {order.customerName} · {order.customerEmail} ·{" "}
                    {order.customerPhone}
                  </p>
                  <p className="text-xs text-[#77736D] mt-0.5">
                    {formatDate(order.createdAt)} ·{" "}
                    {order.paymentMethod.replace("_", " ").toUpperCase()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-serif text-2xl tabular-nums">
                    {formatCurrency(order.total, currencySymbol, currency)}
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#A66B4B]">
                    {order.digitalDownloads.length > 0
                      ? `${order.digitalDownloads.length} download token(s) active`
                      : order.shippingMethodLabel}
                  </p>
                </div>
              </div>

              <ul className="text-xs text-[#4F4C46] space-y-1">
                {order.items.map((item) => (
                  <li key={item.id}>
                    {item.quantity} × <strong>{item.bookTitle}</strong> (
                    {item.formatLabel}) —{" "}
                    {formatCurrency(item.lineTotal, currencySymbol, currency)}
                  </li>
                ))}
              </ul>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="editorial-label">Payment Status</label>
                  <select
                    value={order.paymentStatus}
                    onChange={(e) =>
                      patchOrder(order.id, { paymentStatus: e.target.value })
                    }
                    className="editorial-input text-xs"
                  >
                    <option value="pending">Pending</option>
                    <option value="awaiting_verification">Awaiting Verification</option>
                    <option value="paid">Paid (Release Downloads)</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="editorial-label">Fulfillment Status</label>
                  <select
                    value={order.fulfillmentStatus}
                    onChange={(e) =>
                      patchOrder(order.id, { fulfillmentStatus: e.target.value })
                    }
                    className="editorial-input text-xs"
                  >
                    <option value="unfulfilled">Unfulfilled</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="editorial-label">Tracking Number</label>
                  <div className="flex gap-2">
                    <input
                      value={trackingDraft[order.id] ?? order.trackingNumber ?? ""}
                      onChange={(e) =>
                        setTrackingDraft({
                          ...trackingDraft,
                          [order.id]: e.target.value,
                        })
                      }
                      placeholder="Courier ID"
                      className="editorial-input text-xs flex-1"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patchOrder(order.id, {
                          trackingNumber:
                            trackingDraft[order.id] ?? order.trackingNumber ?? "",
                        })
                      }
                      className="px-3 bg-[#20201E] text-[#F8F6F1] text-xs"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
              {order.paymentStatus === "paid" && (
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#20201E]/8">
                  <p className="text-[11px] text-[#77736D]">
                    Delivery Gmail: <strong className="text-[#20201E]">{order.customerEmail}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => sendToGmail(order)}
                    className="inline-flex items-center gap-1.5 bg-[#A66B4B] text-[#F8F6F1] px-4 py-2 text-[11px] uppercase tracking-[0.14em] hover:bg-[#20201E] transition-colors"
                  >
                    Send / Resend Book to Gmail
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// JOURNAL / BLOG MANAGER
// ---------------------------------------------------------------------------
export function JournalManager({
  posts,
  authorName,
  onChanged,
  onNotify,
}: {
  posts: JournalPost[];
  authorName: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [editing, setEditing] = useState<JournalPost | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch("/api/admin/journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editing,
        slug: editing.slug || slugify(editing.title),
      }),
    });
    if (res.ok) {
      onNotify(`Saved blog post “${editing.title}”.`);
      setEditing(null);
      await onChanged();
    }
  };

  const togglePostQuick = async (
    post: JournalPost,
    patch: Partial<JournalPost>,
    msg: string
  ) => {
    const res = await fetch("/api/admin/journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...post, ...patch }),
    });
    if (res.ok) {
      onNotify(msg);
      await onChanged();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#20201E]/10 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-1.5">
            Editorial Journal
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#20201E]">
            Blogs &amp; Essays
          </h2>
          <p className="text-sm text-[#77736D] mt-1">
            Write, edit, upload cover photography, pin featured pieces, and publish directly to <code>/journal</code>.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: "",
              slug: "",
              title: "",
              excerpt: "",
              content: "",
              coverImageUrl: "/images/journal-library.jpg",
              author: authorName,
              category: "Reflections",
              readingTimeMinutes: 4,
              featured: false,
              status: "published",
              seoTitle: "",
              seoDescription: "",
              publishedAt: new Date().toISOString(),
              createdAt: "",
              updatedAt: "",
            })
          }
          className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Write New Blog
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#20201E]/15 p-6 sm:p-7 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#20201E]/10 pb-3">
            <h3 className="font-serif text-2xl text-[#20201E]">
              {editing.id ? "Edit Blog Post" : "New Blog Post"}
            </h3>
            <label className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] cursor-pointer">
              <input
                type="checkbox"
                checked={editing.featured}
                onChange={(e) =>
                  setEditing({ ...editing, featured: e.target.checked })
                }
                className="accent-[#A66B4B]"
              />
              Featured on Journal
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="editorial-label">Article Title *</label>
              <input
                required
                value={editing.title}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    title: e.target.value,
                    slug: editing.slug || slugify(e.target.value),
                  })
                }
                className="editorial-input"
              />
            </div>
            <div>
              <label className="editorial-label">URL Slug</label>
              <input
                value={editing.slug}
                onChange={(e) =>
                  setEditing({ ...editing, slug: slugify(e.target.value) })
                }
                className="editorial-input font-mono text-xs"
              />
            </div>
            <div>
              <label className="editorial-label">Category</label>
              <input
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value })
                }
                className="editorial-input"
              />
            </div>
            <div>
              <label className="editorial-label">Author Name</label>
              <input
                value={editing.author}
                onChange={(e) =>
                  setEditing({ ...editing, author: e.target.value })
                }
                className="editorial-input"
              />
            </div>
            <div>
              <label className="editorial-label">Status</label>
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    status: e.target.value as "draft" | "published",
                  })
                }
                className="editorial-input"
              >
                <option value="published">Published (Live)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="editorial-label">Short Excerpt</label>
              <textarea
                rows={2}
                value={editing.excerpt}
                onChange={(e) =>
                  setEditing({ ...editing, excerpt: e.target.value })
                }
                className="editorial-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="editorial-label">
                Article Body (blank line starts a new paragraph)
              </label>
              <textarea
                rows={10}
                value={editing.content}
                onChange={(e) =>
                  setEditing({ ...editing, content: e.target.value })
                }
                className="editorial-input"
              />
            </div>
            <div className="sm:col-span-2 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              {editing.coverImageUrl && (
                <img
                  src={editing.coverImageUrl}
                  alt="Cover preview"
                  className="w-24 h-16 object-cover border border-[#20201E]/10 shrink-0"
                />
              )}
              <input
                value={editing.coverImageUrl}
                onChange={(e) =>
                  setEditing({ ...editing, coverImageUrl: e.target.value })
                }
                className="editorial-input flex-1"
                placeholder="Cover image URL"
              />
              <label className="inline-flex items-center justify-center gap-1.5 px-5 py-3 border border-[#20201E]/20 text-xs uppercase cursor-pointer hover:bg-[#EFEBE3] shrink-0">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? "Uploading..." : "Upload Cover"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setUploading(true);
                      const url = await uploadImageFile(f);
                      setUploading(false);
                      if (url) {
                        setEditing({ ...editing, coverImageUrl: url });
                        onNotify("Blog cover uploaded.");
                      }
                    }
                  }}
                />
              </label>
            </div>
            <div>
              <label className="editorial-label">SEO Title (Optional)</label>
              <input
                value={editing.seoTitle || ""}
                onChange={(e) =>
                  setEditing({ ...editing, seoTitle: e.target.value })
                }
                className="editorial-input text-xs"
              />
            </div>
            <div>
              <label className="editorial-label">SEO Description (Optional)</label>
              <input
                value={editing.seoDescription || ""}
                onChange={(e) =>
                  setEditing({ ...editing, seoDescription: e.target.value })
                }
                className="editorial-input text-xs"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={uploading}
              className="bg-[#20201E] text-[#F8F6F1] px-6 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B]"
            >
              Save &amp; Publish Blog
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="border border-[#20201E]/20 px-5 py-2.5 text-xs uppercase tracking-[0.14em]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className={`bg-white border p-5 flex flex-col sm:flex-row sm:items-center gap-5 ${
              post.featured ? "border-[#B59A72]/60" : "border-[#20201E]/10"
            }`}
          >
            <div className="w-28 aspect-[16/10] bg-[#EFEBE3] overflow-hidden shrink-0">
              {post.coverImageUrl && (
                <img
                  src={post.coverImageUrl}
                  alt={post.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-xl text-[#20201E]">
                  {post.title}
                </h3>
                {post.featured && (
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#EFEBE3] text-[#8B563A]">
                    <Star className="w-2.5 h-2.5 fill-current" /> Featured
                  </span>
                )}
                <span
                  className={`text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 ${
                    post.status === "published"
                      ? "bg-[#5C6F63]/15 text-[#3F5347]"
                      : "bg-[#EFEBE3] text-[#77736D]"
                  }`}
                >
                  {post.status}
                </span>
              </div>
              <p className="text-xs text-[#77736D]">
                {post.category} · {formatDate(post.publishedAt)} ·{" "}
                {post.readingTimeMinutes} min read
              </p>
              <p className="text-xs text-[#5C5852] line-clamp-1">{post.excerpt}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  togglePostQuick(
                    post,
                    { featured: !post.featured },
                    post.featured ? "Unpinned essay." : "Pinned essay as featured."
                  )
                }
                title="Toggle featured"
                className={`p-2 border ${
                  post.featured
                    ? "border-[#A66B4B] bg-[#A66B4B] text-[#F8F6F1]"
                    : "border-[#20201E]/15 text-[#77736D] hover:border-[#20201E]"
                }`}
              >
                <Star className="w-3.5 h-3.5" />
              </button>
              <a
                href={`/journal/${post.slug}`}
                target="_blank"
                rel="noreferrer"
                title="Preview live essay"
                className="p-2 border border-[#20201E]/15 text-[#77736D] hover:text-[#20201E]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setEditing(post)}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#20201E]/20 text-xs uppercase hover:bg-[#EFEBE3]"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm(`Delete “${post.title}”?`)) return;
                  await fetch(`/api/admin/journal/${post.id}`, { method: "DELETE" });
                  onNotify("Essay deleted.");
                  await onChanged();
                }}
                aria-label={`Delete ${post.title}`}
                className="p-2 border border-[#20201E]/15 text-[#77736D] hover:text-[#9E2A2B]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// REVIEWS, NEWSLETTER, MESSAGES
// ---------------------------------------------------------------------------
export function CommunityManager({
  reviews,
  books,
  subscribers,
  messages,
  onChanged,
  onNotify,
}: {
  reviews: Review[];
  books: Book[];
  subscribers: NewsletterSubscriber[];
  messages: ContactMessage[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [newName, setNewName] = useState("");
  const [newBookId, setNewBookId] = useState(books[0]?.id || "");
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");

  const addVerifiedReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const book = books.find((b) => b.id === newBookId);
    const res = await fetch("/api/admin/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reviewerName: newName,
        bookId: newBookId || null,
        bookTitle: book?.title,
        rating: newRating,
        comment: newComment,
        verifiedPurchase: true,
        featuredOnHome: true,
      }),
    });
    if (res.ok) {
      setNewName("");
      setNewComment("");
      onNotify("Added authentic reader review.");
      await onChanged();
    }
  };

  return (
    <div className="space-y-10">
      {/* Reviews */}
      <section className="space-y-4">
        <h2 className="font-serif text-3xl text-[#20201E]">Reader Reviews</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-[#77736D] bg-white border border-[#20201E]/10 p-6">
            No reviews submitted yet. Add real reader quotes below or approve reader submissions here.
          </p>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white border border-[#20201E]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{rev.reviewerName}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs text-[#A66B4B]">
                      <Star className="w-3 h-3 fill-current" /> {rev.rating}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#EFEBE3]">
                      {rev.status}
                    </span>
                  </div>
                  <p className="text-sm text-[#4F4C46]">“{rev.comment}”</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {rev.status !== "approved" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/reviews/${rev.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            status: "approved",
                            featuredOnHome: true,
                          }),
                        });
                        onNotify("Review approved & featured.");
                        await onChanged();
                      }}
                      className="px-3 py-1.5 bg-[#20201E] text-[#F8F6F1] text-xs"
                    >
                      Approve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/reviews/${rev.id}`, { method: "DELETE" });
                      onNotify("Review removed.");
                      await onChanged();
                    }}
                    className="p-2 border border-[#20201E]/15 text-[#77736D] hover:text-[#9E2A2B]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={addVerifiedReview}
          className="bg-[#EFEBE3]/65 border border-[#20201E]/10 p-5 space-y-3"
        >
          <p className="text-xs uppercase tracking-[0.16em] text-[#A66B4B]">
            Record Genuine Reader Feedback
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Reader name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="editorial-input text-xs"
            />
            <select
              value={newBookId}
              onChange={(e) => setNewBookId(e.target.value)}
              className="editorial-input text-xs"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
            <select
              value={newRating}
              onChange={(e) => setNewRating(Number(e.target.value))}
              className="editorial-input text-xs"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Exact verified reader quote..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="editorial-input text-xs"
          />
          <button
            type="submit"
            className="bg-[#20201E] text-[#F8F6F1] px-4 py-2 text-xs uppercase tracking-[0.14em]"
          >
            Publish Review
          </button>
        </form>
      </section>

      {/* Newsletter Subscribers */}
      <section className="space-y-4">
        <h2 className="font-serif text-3xl text-[#20201E]">
          Newsletter Subscribers ({subscribers.length})
        </h2>
        <div className="bg-white border border-[#20201E]/10 divide-y divide-[#20201E]/8">
          {subscribers.length === 0 ? (
            <p className="p-6 text-sm text-[#77736D]">No subscribers yet.</p>
          ) : (
            subscribers.map((sub) => (
              <div
                key={sub.id}
                className="px-5 py-3.5 flex items-center justify-between text-sm"
              >
                <span>{sub.email}</span>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-[#77736D]">
                    {formatDate(sub.subscribedAt)}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/newsletter/${sub.id}`, {
                        method: "DELETE",
                      });
                      onNotify("Subscriber removed.");
                      await onChanged();
                    }}
                    className="text-[#77736D] hover:text-[#9E2A2B]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Contact Messages */}
      <section className="space-y-4">
        <h2 className="font-serif text-3xl text-[#20201E]">
          Inbox Messages ({messages.length})
        </h2>
        <div className="space-y-3">
          {messages.length === 0 ? (
            <p className="p-6 bg-white border border-[#20201E]/10 text-sm text-[#77736D]">
              No contact messages yet.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`border p-5 space-y-2 ${
                  m.isRead
                    ? "bg-white border-[#20201E]/10"
                    : "bg-[#EFEBE3]/60 border-[#A66B4B]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-medium text-sm text-[#20201E]">
                    {m.subject} — {m.name} ({m.email})
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/messages/${m.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ isRead: !m.isRead }),
                      });
                      await onChanged();
                    }}
                    className="text-xs text-[#A66B4B] hover:underline"
                  >
                    {m.isRead ? "Mark unread" : "Mark read"}
                  </button>
                </div>
                <p className="text-sm text-[#4F4C46]">{m.message}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SITE SETTINGS & HOMEPAGE CMS
// ---------------------------------------------------------------------------
export function SettingsManager({
  siteSettings,
  books,
  onChanged,
  onNotify,
}: {
  siteSettings: SiteSettings;
  books: Book[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<SiteSettings>(structuredClone(siteSettings));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        onNotify("Site settings & homepage saved.");
        await onChanged();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl text-[#20201E]">
            Site Settings &amp; Homepage CMS
          </h2>
          <p className="text-sm text-[#77736D]">
            Update your brand name, hero headline, featured book, author biography, and store configuration.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-6 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors"
        >
          <Check className="w-4 h-4" />
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {/* Brand Identity */}
      <div className="bg-white border border-[#20201E]/10 p-6 space-y-4">
        <h3 className="font-serif text-xl">Brand &amp; Author Identity</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="editorial-label">Brand Name</label>
            <input
              value={draft.brandName}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Author Name</label>
            <input
              value={draft.authorName}
              onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Contact Email</label>
            <input
              type="email"
              value={draft.contactEmail}
              onChange={(e) =>
                setDraft({ ...draft, contactEmail: e.target.value })
              }
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Location</label>
            <input
              value={draft.location}
              onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              className="editorial-input"
            />
          </div>
          <div className="sm:col-span-2 flex gap-3">
            <input
              value={draft.authorPortraitUrl}
              onChange={(e) =>
                setDraft({ ...draft, authorPortraitUrl: e.target.value })
              }
              className="editorial-input flex-1"
              placeholder="Author Portrait URL"
            />
            <label className="inline-flex items-center gap-1.5 px-4 border border-[#20201E]/20 text-xs uppercase cursor-pointer hover:bg-[#EFEBE3]">
              <Upload className="w-3.5 h-3.5" />
              Upload Portrait
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const url = await uploadImageFile(f);
                    if (url) setDraft({ ...draft, authorPortraitUrl: url });
                  }
                }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Homepage Hero */}
      <div className="bg-white border border-[#20201E]/10 p-6 space-y-4">
        <h3 className="font-serif text-xl">Homepage Hero</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="editorial-label">Headline Line 1</label>
            <input
              value={draft.hero.headlineLine1}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  hero: { ...draft.hero, headlineLine1: e.target.value },
                })
              }
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Headline Line 2 (Italic)</label>
            <input
              value={draft.hero.headlineLine2}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  hero: { ...draft.hero, headlineLine2: e.target.value },
                })
              }
              className="editorial-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="editorial-label">Supporting Description</label>
            <textarea
              rows={2}
              value={draft.hero.description}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  hero: { ...draft.hero, description: e.target.value },
                })
              }
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Hero Featured Book</label>
            <select
              value={draft.hero.featuredBookId || ""}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  hero: {
                    ...draft.hero,
                    featuredBookId: e.target.value || null,
                  },
                })
              }
              className="editorial-input"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="editorial-label">Primary Button Text</label>
            <input
              value={draft.hero.primaryCtaLabel}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  hero: { ...draft.hero, primaryCtaLabel: e.target.value },
                })
              }
              className="editorial-input"
            />
          </div>
        </div>
      </div>

      {/* Author Intro */}
      <div className="bg-white border border-[#20201E]/10 p-6 space-y-4">
        <h3 className="font-serif text-xl">Author Introduction</h3>
        <div>
          <label className="editorial-label">Section Heading</label>
          <input
            value={draft.authorIntro.heading}
            onChange={(e) =>
              setDraft({
                ...draft,
                authorIntro: { ...draft.authorIntro, heading: e.target.value },
              })
            }
            className="editorial-input"
          />
        </div>
        <div>
          <label className="editorial-label">Short Biography</label>
          <textarea
            rows={3}
            value={draft.authorIntro.shortBio}
            onChange={(e) =>
              setDraft({
                ...draft,
                authorIntro: { ...draft.authorIntro, shortBio: e.target.value },
              })
            }
            className="editorial-input"
          />
        </div>
        <div>
          <label className="editorial-label">Writing Philosophy Quote</label>
          <textarea
            rows={2}
            value={draft.authorIntro.philosophy}
            onChange={(e) =>
              setDraft({
                ...draft,
                authorIntro: {
                  ...draft.authorIntro,
                  philosophy: e.target.value,
                },
              })
            }
            className="editorial-input"
          />
        </div>
      </div>

      {/* Payment & Shipping Toggles */}
      <div className="bg-white border border-[#20201E]/10 p-6 space-y-4">
        <h3 className="font-serif text-xl">Payment Methods</h3>
        <div className="space-y-2.5">
          {draft.paymentMethods.map((pm, idx) => (
            <label
              key={pm.id}
              className="flex items-start justify-between gap-4 p-3.5 border border-[#20201E]/10 cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-[#20201E]">{pm.label}</p>
                <p className="text-xs text-[#77736D]">{pm.description}</p>
              </div>
              <input
                type="checkbox"
                checked={pm.enabled}
                onChange={(e) => {
                  const next = [...draft.paymentMethods];
                  next[idx] = { ...next[idx], enabled: e.target.checked };
                  setDraft({ ...draft, paymentMethods: next });
                }}
                className="mt-1 accent-[#A66B4B]"
              />
            </label>
          ))}
        </div>
      </div>
    </form>
  );
}
