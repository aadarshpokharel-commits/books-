"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  BookOpen,
  UserCircle2,
  Tag,
  Package,
  FileText,
  MessageSquare,
  Settings,
  LogOut,
  ExternalLink,
  Check,
  ShieldCheck,
  Plus,
  Pin,
  Menu,
  X,
  Lock,
} from "lucide-react";
import { StoreDatabase } from "@/types/store";
import { AuditLogEntry } from "@/lib/audit";
import { formatCurrency, formatDate } from "@/lib/format";
import { BooksManager } from "./BooksManager";
import { SalesAnalytics } from "./SalesAnalytics";
import { AboutProfileEditor } from "./AboutProfileEditor";
import { SecurityPanel } from "./SecurityPanel";
import {
  CommunityManager,
  GenresManager,
  JournalManager,
  OrdersManager,
  SettingsManager,
} from "./GenresOrdersContent";

type TabId =
  | "overview"
  | "sales"
  | "books"
  | "about"
  | "journal"
  | "orders"
  | "genres"
  | "community"
  | "settings"
  | "security";

export function AdminDashboardClient({
  initialData,
  initialAuditLogs = [],
  adminEmail,
  authMode,
  storageLabel,
  mfaEnrolled = false,
}: {
  initialData: StoreDatabase;
  initialAuditLogs?: AuditLogEntry[];
  adminEmail: string;
  authMode: "supabase" | "local";
  storageLabel?: string;
  mfaEnrolled?: boolean;
}) {
  const router = useRouter();
  const [data, setData] = useState<StoreDatabase>(initialData);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [createBookOnOpen, setCreateBookOnOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const notify = (msg: string) => {
    setNotice(msg);
    window.setTimeout(
      () => setNotice((prev) => (prev === msg ? null : prev)),
      3500
    );
  };

  const refreshData = async () => {
    const res = await fetch("/api/admin/dashboard");
    if (res.ok) {
      const json = await res.json();
      if (json.data) setData(json.data);
      router.refresh();
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const totalRevenue = data.orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + o.total, 0);
  const pendingRevenue = data.orders
    .filter(
      (o) =>
        o.paymentStatus === "pending" ||
        o.paymentStatus === "awaiting_verification"
    )
    .reduce((sum, o) => sum + o.total, 0);
  const totalCopiesPaid = data.orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce(
      (s, o) => s + o.items.reduce((is, i) => is + i.quantity, 0),
      0
    );
  const pinnedHeroBook =
    data.books.find((b) => b.heroFeatured) ||
    data.books.find((b) => b.id === data.siteSettings.hero.featuredBookId);

  const currency = data.siteSettings.currency;
  const symbol = data.siteSettings.currencySymbol;
  const authorAvatar =
    data.siteSettings.authorProfile.profilePictureUrl ||
    data.siteSettings.authorPortraitUrl;

  const navItems: {
    id: TabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: "sales",
      label: "Sales Tracking",
      icon: <TrendingUp className="w-4 h-4" />,
    },
    {
      id: "books",
      label: "Books & Pricing",
      icon: <BookOpen className="w-4 h-4" />,
      badge: data.books.length,
    },
    {
      id: "about",
      label: "About & Profile",
      icon: <UserCircle2 className="w-4 h-4" />,
    },
    {
      id: "journal",
      label: "Blogs / Journal",
      icon: <FileText className="w-4 h-4" />,
      badge: data.journalPosts.length,
    },
    {
      id: "orders",
      label: "Orders",
      icon: <Package className="w-4 h-4" />,
      badge: data.orders.length,
    },
    {
      id: "genres",
      label: "Genres",
      icon: <Tag className="w-4 h-4" />,
      badge: data.genres.length,
    },
    {
      id: "community",
      label: "Reviews & Inbox",
      icon: <MessageSquare className="w-4 h-4" />,
      badge:
        data.reviews.filter((r) => r.status === "pending").length +
          data.contactMessages.filter((m) => !m.isRead).length || undefined,
    },
    {
      id: "settings",
      label: "Site & CMS",
      icon: <Settings className="w-4 h-4" />,
    },
    {
      id: "security",
      label: mfaEnrolled ? "Security & 2FA ✓" : "Security & 2FA",
      icon: <Lock className="w-4 h-4" />,
    },
  ];

  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#20201E] text-[#F8F6F1]">
      {/* Brand Lockup */}
      <div className="px-6 py-6 border-b border-[#F8F6F1]/10 flex items-center justify-between">
        <div>
          <p className="font-serif text-[17px] tracking-[0.14em] uppercase">
            {data.siteSettings.brandName}
          </p>
          <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#B59A72] mt-1.5">
            <ShieldCheck className="w-3 h-3" />
            Author-Only Studio
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-[#C8C3BA]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Author Identity Card */}
      <div className="px-6 py-5 border-b border-[#F8F6F1]/10 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-full overflow-hidden bg-[#33322E] border border-[#B59A72]/50 shrink-0">
          {authorAvatar && (
            <img
              src={authorAvatar}
              alt={data.siteSettings.authorName}
              className="w-full h-full object-cover object-top"
            />
          )}
        </div>
        <div className="min-w-0">
          <p className="font-serif text-base text-[#F8F6F1] truncate">
            {data.siteSettings.authorName}
          </p>
          <button
            type="button"
            onClick={() => selectTab("about")}
            className="text-[10px] uppercase tracking-[0.16em] text-[#B59A72] hover:text-[#F8F6F1] transition-colors"
          >
            Edit Profile &amp; Photo
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Author Studio Navigation"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm transition-colors text-left rounded-[2px] ${
                active
                  ? "bg-[#A66B4B] text-[#F8F6F1] font-medium"
                  : "text-[#C8C3BA] hover:bg-[#F8F6F1]/8 hover:text-[#F8F6F1]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                {item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-sm tabular-nums ${
                    active ? "bg-black/20" : "bg-[#F8F6F1]/10"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Session Controls */}
      <div className="p-5 border-t border-[#F8F6F1]/10 space-y-3 text-xs">
        <p className="text-[#9E998F] truncate">{adminEmail}</p>
        <p className="text-[10px] uppercase tracking-[0.14em] text-[#B59A72]">
          {storageLabel || (authMode === "supabase" ? "Supabase Auth + RLS" : "Local JSON Store")}
        </p>
        <Link
          href="/"
          className="flex items-center gap-2 text-[#C8C3BA] hover:text-[#F8F6F1] transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Customer Storefront
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2 text-[#C8C3BA] hover:text-[#E69C8E] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F6F1] flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-68 xl:w-72 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Header Bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-[#20201E] text-[#F8F6F1] px-4 py-3.5 flex items-center justify-between border-b border-[#F8F6F1]/10">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open menu"
          className="p-1.5"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="font-serif text-sm tracking-[0.14em] uppercase">
          Author Studio
        </span>
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          className="p-1.5 text-[#C8C3BA]"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Mobile Sidebar Overlay */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-[#20201E]/55"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85%] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Editorial Workspace */}
      <div className="flex-1 min-w-0 editorial-paper">
        {/* Top Utility Strip */}
        <div className="border-b border-[#20201E]/10 bg-[#F8F6F1]/90 backdrop-blur-sm sticky top-[52px] lg:top-0 z-30">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#77736D]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A66B4B]" />
              <span className="hidden sm:inline">Private Author Workspace</span>
              <span className="sm:hidden">Author Only</span>
              <span>/</span>
              <span className="text-[#20201E] font-medium">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                className="hidden sm:inline-flex items-center gap-1.5 border border-[#20201E]/20 bg-white px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] hover:bg-[#EFEBE3] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Customer View
              </Link>
              <button
                type="button"
                onClick={() => {
                  setCreateBookOnOpen(true);
                  selectTab("books");
                }}
                className="inline-flex items-center gap-1.5 bg-[#20201E] text-[#F8F6F1] px-4 py-2 text-[11px] uppercase tracking-[0.14em] hover:bg-[#A66B4B] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Book
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-8">
          {/* Live Toast Banner */}
          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-between gap-3 bg-[#20201E] text-[#F8F6F1] px-5 py-3.5 text-xs tracking-wide shadow-lg border-l-2 border-[#B59A72]"
            >
              <span className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#B59A72] shrink-0" />
                {notice}
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
                className="text-[#C8C3BA] hover:text-[#F8F6F1]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <div className="space-y-8">
              {/* Greeting Banner */}
              <div className="bg-[#EFEBE3] border border-[#20201E]/10 p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B]">
                    Publisher&apos;s Desk
                  </p>
                  <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#20201E] leading-[1.1]">
                    Welcome back, {data.siteSettings.authorName.split(" ")[0]}.
                  </h1>
                  <p className="text-sm text-[#5C5852] leading-relaxed">
                    Track verified book sales, manage prices and cover thumbnails, pin featured editions, publish essays, and update your author biography from one private desk.
                  </p>
                </div>

                {pinnedHeroBook && (
                  <div className="bg-[#F8F6F1] border border-[#20201E]/12 p-4 flex items-center gap-4 shrink-0 md:max-w-xs">
                    <div className="w-12 aspect-[2/3] bg-[#EFEBE3] overflow-hidden shrink-0">
                      {pinnedHeroBook.coverImageUrl && (
                        <img
                          src={pinnedHeroBook.coverImageUrl}
                          alt={pinnedHeroBook.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-[#A66B4B]">
                        <Pin className="w-2.5 h-2.5" /> Pinned Hero
                      </p>
                      <p className="font-serif text-base text-[#20201E] truncate">
                        {pinnedHeroBook.title}
                      </p>
                      <button
                        type="button"
                        onClick={() => selectTab("books")}
                        className="text-[11px] text-[#77736D] hover:text-[#20201E] underline mt-0.5"
                      >
                        Change pin
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Core KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    label: "Verified Sales",
                    value: formatCurrency(totalRevenue, symbol, currency),
                    hint: `${totalCopiesPaid} copies paid`,
                    action: () => selectTab("sales"),
                  },
                  {
                    label: "Pending Verification",
                    value: formatCurrency(pendingRevenue, symbol, currency),
                    hint: `${data.orders.filter((o) => o.paymentStatus !== "paid").length} awaiting`,
                    action: () => selectTab("orders"),
                  },
                  {
                    label: "Published Books",
                    value: String(
                      data.books.filter((b) => b.status === "published").length
                    ),
                    hint: `${data.books.length} total in catalogue`,
                    action: () => selectTab("books"),
                  },
                  {
                    label: "Journal Essays",
                    value: String(
                      data.journalPosts.filter((p) => p.status === "published")
                        .length
                    ),
                    hint: `${data.newsletterSubscribers.length} subscribers`,
                    action: () => selectTab("journal"),
                  },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={stat.action}
                    className="text-left bg-white border border-[#20201E]/10 p-6 space-y-1.5 hover:border-[#A66B4B]/60 transition-colors group"
                  >
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#77736D]">
                      {stat.label}
                    </p>
                    <p className="font-serif text-3xl text-[#20201E] tabular-nums group-hover:text-[#A66B4B] transition-colors">
                      {stat.value}
                    </p>
                    <p className="text-xs text-[#A66B4B]">{stat.hint}</p>
                  </button>
                ))}
              </div>

              {/* Quick Author Action Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    title: "Sales Tracking",
                    desc: "Revenue trends, top books, format split & CSV export.",
                    icon: TrendingUp,
                    tab: "sales" as TabId,
                  },
                  {
                    title: "Books & Pinning",
                    desc: "Add, delete, price, replace thumbnails & pin editions.",
                    icon: BookOpen,
                    tab: "books" as TabId,
                  },
                  {
                    title: "About & Portrait",
                    desc: "Update biography and separate profile photographs.",
                    icon: UserCircle2,
                    tab: "about" as TabId,
                  },
                  {
                    title: "Blogs & Essays",
                    desc: "Publish, edit, pin & replace cover images on essays.",
                    icon: FileText,
                    tab: "journal" as TabId,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => selectTab(card.tab)}
                      className="text-left bg-white border border-[#20201E]/10 p-5 space-y-2.5 hover:bg-[#EFEBE3]/60 hover:border-[#20201E]/25 transition-colors"
                    >
                      <Icon className="w-5 h-5 text-[#A66B4B]" />
                      <h2 className="font-serif text-xl text-[#20201E]">
                        {card.title}
                      </h2>
                      <p className="text-xs text-[#5C5852] leading-relaxed">
                        {card.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Recent Orders Ledger */}
              <section className="bg-white border border-[#20201E]/10 p-6 sm:p-7 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#20201E]">
                    Recent Orders
                  </h2>
                  <button
                    type="button"
                    onClick={() => selectTab("sales")}
                    className="text-xs uppercase tracking-[0.14em] text-[#A66B4B] hover:underline"
                  >
                    Open Full Sales Report →
                  </button>
                </div>
                {data.orders.length === 0 ? (
                  <p className="text-sm text-[#77736D] py-6">
                    No customer orders recorded yet. Every order placed on the storefront appears here in real time.
                  </p>
                ) : (
                  <div className="divide-y divide-[#20201E]/8 text-sm">
                    {data.orders.slice(0, 6).map((o) => (
                      <div
                        key={o.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-mono text-xs font-semibold mr-3">
                            {o.orderNumber}
                          </span>
                          <span>{o.customerName}</span>
                          <span className="text-xs text-[#77736D] ml-2">
                            {formatDate(o.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#EFEBE3]">
                            {o.paymentStatus}
                          </span>
                          <span className="font-medium tabular-nums">
                            {formatCurrency(o.total, symbol, currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === "sales" && (
            <SalesAnalytics
              orders={data.orders}
              books={data.books}
              genres={data.genres}
              currency={currency}
              currencySymbol={symbol}
            />
          )}

          {activeTab === "books" && (
            <BooksManager
              books={data.books}
              genres={data.genres}
              authorName={data.siteSettings.authorName}
              currency={currency}
              currencySymbol={symbol}
              onChanged={refreshData}
              onNotify={notify}
              initialCreate={createBookOnOpen}
              onConsumeCreate={() => setCreateBookOnOpen(false)}
            />
          )}

          {activeTab === "about" && (
            <AboutProfileEditor
              siteSettings={data.siteSettings}
              onChanged={refreshData}
              onNotify={notify}
            />
          )}

          {activeTab === "genres" && (
            <GenresManager
              genres={data.genres}
              onChanged={refreshData}
              onNotify={notify}
            />
          )}

          {activeTab === "orders" && (
            <OrdersManager
              orders={data.orders}
              currency={currency}
              currencySymbol={symbol}
              onChanged={refreshData}
              onNotify={notify}
            />
          )}

          {activeTab === "journal" && (
            <JournalManager
              posts={data.journalPosts}
              authorName={data.siteSettings.authorName}
              onChanged={refreshData}
              onNotify={notify}
            />
          )}

          {activeTab === "community" && (
            <CommunityManager
              reviews={data.reviews}
              books={data.books}
              subscribers={data.newsletterSubscribers}
              messages={data.contactMessages}
              onChanged={refreshData}
              onNotify={notify}
            />
          )}

          {activeTab === "settings" && (
            <SettingsManager
              siteSettings={data.siteSettings}
              books={data.books}
              onChanged={refreshData}
              onNotify={notify}
            />
          )}

          {activeTab === "security" && (
            <SecurityPanel
              authMode={authMode}
              adminEmail={adminEmail}
              initialLogs={initialAuditLogs}
              onNotify={notify}
            />
          )}
        </div>
      </div>
    </div>
  );
}
