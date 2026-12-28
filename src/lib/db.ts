import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  Book,
  ContactMessage,
  DigitalDownloadGrant,
  Genre,
  JournalPost,
  NewsletterSubscriber,
  Order,
  Review,
  SiteSettings,
  StoreDatabase,
} from "@/types/store";
import { INITIAL_STORE_DATA } from "./seed-data";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseAdminClient } from "./supabase/server";
import { isKvConfigured, kvGetJson, kvSetJson } from "./kv";

const KV_STORE_KEY = "authors-edition:store:v1";

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.join("/tmp", "authors-edition", "data")
  : path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");
const UPLOADS_DIR = IS_SERVERLESS
  ? path.join("/tmp", "authors-edition", "uploads")
  : path.join(process.cwd(), "public", "uploads");
const EBOOKS_DIR = IS_SERVERLESS
  ? path.join("/tmp", "authors-edition", "ebooks")
  : path.join(process.cwd(), "data", "ebooks");

const globalForStore = globalThis as typeof globalThis & {
  __aeMemoryStore?: StoreDatabase;
};

function ensureDirs(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    if (!fs.existsSync(EBOOKS_DIR)) fs.mkdirSync(EBOOKS_DIR, { recursive: true });
    return true;
  } catch {
    return false;
  }
}

function readLocalStore(): StoreDatabase {
  try {
    const writable = ensureDirs();
    if (!writable) {
      if (!globalForStore.__aeMemoryStore) {
        globalForStore.__aeMemoryStore = structuredClone(INITIAL_STORE_DATA);
      }
      return globalForStore.__aeMemoryStore;
    }

    if (!fs.existsSync(STORE_FILE)) {
      const seed = structuredClone(INITIAL_STORE_DATA);
      try {
        fs.writeFileSync(STORE_FILE, JSON.stringify(seed, null, 2), "utf8");
      } catch {
        // Read-only fallback
      }
      globalForStore.__aeMemoryStore = seed;
      return seed;
    }

    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as StoreDatabase;
    const normalized: StoreDatabase = {
      genres: parsed.genres ?? INITIAL_STORE_DATA.genres,
      books: parsed.books ?? INITIAL_STORE_DATA.books,
      reviews: parsed.reviews ?? [],
      journalPosts: parsed.journalPosts ?? INITIAL_STORE_DATA.journalPosts,
      orders: parsed.orders ?? [],
      newsletterSubscribers: parsed.newsletterSubscribers ?? [],
      contactMessages: parsed.contactMessages ?? [],
      siteSettings: parsed.siteSettings ?? INITIAL_STORE_DATA.siteSettings,
    };
    globalForStore.__aeMemoryStore = normalized;
    return normalized;
  } catch {
    if (!globalForStore.__aeMemoryStore) {
      globalForStore.__aeMemoryStore = structuredClone(INITIAL_STORE_DATA);
    }
    return globalForStore.__aeMemoryStore;
  }
}

function writeLocalStore(db: StoreDatabase): void {
  globalForStore.__aeMemoryStore = db;
  try {
    if (!ensureDirs()) return;
    const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmpFile, STORE_FILE);
  } catch {
    // Keep updated copy in memory on read-only serverless filesystems
  }
}

async function readPersistentStore(): Promise<StoreDatabase> {
  if (isKvConfigured()) {
    try {
      const existing = await kvGetJson<Partial<StoreDatabase>>(KV_STORE_KEY);
      if (existing) {
        const normalized: StoreDatabase = {
          genres: existing.genres ?? INITIAL_STORE_DATA.genres,
          books: existing.books ?? INITIAL_STORE_DATA.books,
          reviews: existing.reviews ?? [],
          journalPosts: existing.journalPosts ?? INITIAL_STORE_DATA.journalPosts,
          orders: existing.orders ?? [],
          newsletterSubscribers: existing.newsletterSubscribers ?? [],
          contactMessages: existing.contactMessages ?? [],
          siteSettings: existing.siteSettings ?? INITIAL_STORE_DATA.siteSettings,
        };
        globalForStore.__aeMemoryStore = normalized;
        return normalized;
      }
      // First run against empty Upstash Redis: seed initial catalogue permanently
      const seed = structuredClone(INITIAL_STORE_DATA);
      await kvSetJson(KV_STORE_KEY, seed);
      globalForStore.__aeMemoryStore = seed;
      return seed;
    } catch (err) {
      console.error("Upstash Redis read failed, falling back:", err);
    }
  }
  return readLocalStore();
}

async function writePersistentStore(db: StoreDatabase): Promise<void> {
  globalForStore.__aeMemoryStore = db;
  if (isKvConfigured()) {
    await kvSetJson(KV_STORE_KEY, db);
    return;
  }
  writeLocalStore(db);
}

// ---------------------------------------------------------------------------
// Unified Store Read Helpers (Supabase when configured, local JSON otherwise)
// ---------------------------------------------------------------------------

export async function getStoreSnapshot(): Promise<StoreDatabase> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createSupabaseAdminClient();
      if (supabase) {
        const [
          genresRes,
          booksRes,
          formatsRes,
          reviewsRes,
          postsRes,
          ordersRes,
          itemsRes,
          downloadsRes,
          subsRes,
          msgsRes,
          settingsRes,
        ] = await Promise.all([
        supabase.from("genres").select("*").order("sort_order", { ascending: true }),
        supabase.from("books").select("*").order("sort_order", { ascending: true }),
        supabase.from("book_formats").select("*").order("sort_order", { ascending: true }),
        supabase.from("reviews").select("*").order("created_at", { ascending: false }),
        supabase.from("journal_posts").select("*").order("published_at", { ascending: false }),
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("order_items").select("*"),
        supabase.from("digital_downloads").select("*"),
        supabase.from("newsletter_subscribers").select("*").order("subscribed_at", { ascending: false }),
        supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
        supabase.from("site_settings").select("*").eq("id", "default").maybeSingle(),
      ]);

      const formatsByBook = new Map<string, Book["formats"]>();
      for (const f of formatsRes.data ?? []) {
        const list = formatsByBook.get(f.book_id) ?? [];
        list.push({
          id: f.id,
          bookId: f.book_id,
          formatType: f.format_type,
          label: f.label,
          price: f.price,
          compareAtPrice: f.compare_at_price,
          sku: f.sku ?? undefined,
          inventoryCount: f.inventory_count,
          isDigital: f.is_digital,
          digitalFilePath: f.digital_file_path,
          isAvailable: f.is_available,
          sortOrder: f.sort_order,
        });
        formatsByBook.set(f.book_id, list);
      }

      const itemsByOrder = new Map<string, Order["items"]>();
      for (const item of itemsRes.data ?? []) {
        const list = itemsByOrder.get(item.order_id) ?? [];
        list.push({
          id: item.id,
          bookId: item.book_id ?? "",
          formatId: item.format_id ?? "",
          bookTitle: item.book_title,
          bookSlug: item.book_slug,
          formatLabel: item.format_label,
          formatType: item.format_type,
          isDigital: item.is_digital,
          coverImageUrl: "",
          unitPrice: item.unit_price,
          quantity: item.quantity,
          lineTotal: item.line_total,
        });
        itemsByOrder.set(item.order_id, list);
      }

      const downloadsByOrder = new Map<string, DigitalDownloadGrant[]>();
      for (const dl of downloadsRes.data ?? []) {
        const list = downloadsByOrder.get(dl.order_id) ?? [];
        list.push({
          id: dl.id,
          orderId: dl.order_id,
          orderItemId: dl.order_item_id,
          bookId: dl.book_id ?? "",
          bookTitle: "",
          customerEmail: dl.customer_email,
          token: dl.token,
          filePath: dl.file_path,
          downloadCount: dl.download_count,
          maxDownloads: dl.max_downloads,
          expiresAt: dl.expires_at,
        });
        downloadsByOrder.set(dl.order_id, list);
      }

      const books: Book[] = (booksRes.data ?? []).map((b) => ({
        id: b.id,
        slug: b.slug,
        title: b.title,
        subtitle: b.subtitle ?? "",
        author: b.author,
        genreId: b.genre_id,
        shortDescription: b.short_description ?? "",
        fullDescription: b.full_description ?? "",
        coverImageUrl: b.cover_image_url ?? "",
        coverHasTypography: Boolean(b.cover_has_typography),
        galleryImages: b.gallery_images ?? [],
        currency: b.currency ?? "USD",
        isbn: b.isbn ?? undefined,
        pages: b.pages,
        language: b.language ?? "English",
        publishedDate: b.published_date ?? undefined,
        publisher: b.publisher ?? "Author's Edition Press",
        dimensions: b.dimensions ?? undefined,
        weight: b.weight ?? undefined,
        keyThemes: b.key_themes ?? [],
        whatToExpect: b.what_to_expect ?? [],
        featured: Boolean(b.featured),
        heroFeatured: Boolean(b.hero_featured),
        status: b.status,
        sortOrder: b.sort_order ?? 0,
        visualTheme: b.visual_theme,
        formats: formatsByBook.get(b.id) ?? [],
        createdAt: b.created_at,
        updatedAt: b.updated_at,
      }));

      const genres: Genre[] = (genresRes.data ?? []).map((g) => ({
        id: g.id,
        slug: g.slug,
        name: g.name,
        description: g.description ?? "",
        imageUrl: g.image_url ?? "",
        accentColor: g.accent_color ?? "#A66B4B",
        surfaceColor: g.surface_color ?? "#EFEBE3",
        sortOrder: g.sort_order ?? 0,
        isVisible: Boolean(g.is_visible),
      }));

      const s = settingsRes.data;
      const siteSettings: SiteSettings = s
        ? {
            brandName: s.brand_name,
            brandTagline: s.brand_tagline,
            authorName: s.author_name,
            authorPortraitUrl: s.author_portrait_url ?? "",
            contactEmail: s.contact_email,
            location: s.location,
            currency: s.currency,
            currencySymbol: s.currency_symbol,
            hero: { ...INITIAL_STORE_DATA.siteSettings.hero, ...(s.hero ?? {}) },
            authorIntro: {
              ...INITIAL_STORE_DATA.siteSettings.authorIntro,
              ...(s.author_intro ?? {}),
            },
            authorProfile: {
              ...INITIAL_STORE_DATA.siteSettings.authorProfile,
              ...(s.author_profile ?? {}),
            },
            homepageSections: {
              ...INITIAL_STORE_DATA.siteSettings.homepageSections,
              ...(s.homepage_sections ?? {}),
            },
            socialLinks: {
              ...INITIAL_STORE_DATA.siteSettings.socialLinks,
              ...(s.social_links ?? {}),
            },
            shippingMethods:
              s.shipping_methods?.length > 0
                ? s.shipping_methods
                : INITIAL_STORE_DATA.siteSettings.shippingMethods,
            paymentMethods:
              s.payment_config?.paymentMethods ??
              INITIAL_STORE_DATA.siteSettings.paymentMethods,
            updatedAt: s.updated_at,
          }
        : INITIAL_STORE_DATA.siteSettings;

      return {
        genres,
        books,
        reviews: (reviewsRes.data ?? []).map((r) => ({
          id: r.id,
          bookId: r.book_id,
          reviewerName: r.reviewer_name,
          reviewerEmail: r.reviewer_email ?? undefined,
          avatarUrl: r.avatar_url ?? undefined,
          rating: r.rating,
          title: r.title ?? "",
          comment: r.comment,
          verifiedPurchase: Boolean(r.verified_purchase),
          featuredOnHome: Boolean(r.featured_on_home),
          status: r.status,
          createdAt: r.created_at,
        })),
        journalPosts: (postsRes.data ?? []).map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt ?? "",
          content: p.content ?? "",
          coverImageUrl: p.cover_image_url ?? "",
          author: p.author,
          category: p.category,
          readingTimeMinutes: p.reading_time_minutes ?? 4,
          featured: Boolean(p.featured),
          status: p.status,
          seoTitle: p.seo_title ?? undefined,
          seoDescription: p.seo_description ?? undefined,
          publishedAt: p.published_at ?? p.created_at,
          createdAt: p.created_at,
          updatedAt: p.updated_at,
        })),
        orders: (ordersRes.data ?? []).map((o) => ({
          id: o.id,
          orderNumber: o.order_number,
          customerName: o.customer_name,
          customerEmail: o.customer_email,
          customerPhone: o.customer_phone ?? "",
          shippingAddress: o.shipping_address,
          shippingMethod: o.shipping_method,
          shippingMethodLabel: o.shipping_method,
          shippingFee: o.shipping_fee,
          subtotal: o.subtotal,
          total: o.total,
          currency: o.currency,
          paymentMethod: o.payment_method,
          paymentStatus: o.payment_status,
          paymentReference: o.payment_reference ?? undefined,
          fulfillmentStatus: o.fulfillment_status,
          trackingNumber: o.tracking_number ?? undefined,
          trackingUrl: o.tracking_url ?? undefined,
          notes: o.notes ?? undefined,
          items: itemsByOrder.get(o.id) ?? [],
          digitalDownloads: downloadsByOrder.get(o.id) ?? [],
          createdAt: o.created_at,
          updatedAt: o.updated_at,
        })),
        newsletterSubscribers: (subsRes.data ?? []).map((sub) => ({
          id: sub.id,
          email: sub.email,
          name: sub.name ?? undefined,
          status: sub.status,
          subscribedAt: sub.subscribed_at,
        })),
        contactMessages: (msgsRes.data ?? []).map((m) => ({
          id: m.id,
          name: m.name,
          email: m.email,
          subject: m.subject,
          message: m.message,
          isRead: Boolean(m.is_read),
          createdAt: m.created_at,
        })),
        siteSettings,
      };
      }
    } catch (err) {
      console.error("Supabase getStoreSnapshot failed, falling back to local seed:", err);
    }
  }

  return await readPersistentStore();
}

export async function getPublicStoreData() {
  const db = await getStoreSnapshot();
  const visibleGenres = [...db.genres]
    .filter((g) => g.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const publishedBooks = [...db.books]
    .filter((b) => b.status === "published")
    .sort((a, b) => {
      // Pinned Hero book first, then Featured/Pinned books, then curated sortOrder
      if (a.heroFeatured !== b.heroFeatured) return a.heroFeatured ? -1 : 1;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  const approvedReviews = db.reviews
    .filter((r) => r.status === "approved")
    .map((r) => ({
      ...r,
      bookTitle:
        r.bookTitle ||
        db.books.find((b) => b.id === r.bookId)?.title ||
        undefined,
    }));
  const publishedPosts = [...db.journalPosts]
    .filter((p) => p.status === "published")
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

  return {
    genres: visibleGenres,
    books: publishedBooks,
    reviews: approvedReviews,
    journalPosts: publishedPosts,
    siteSettings: db.siteSettings,
  };
}

// ---------------------------------------------------------------------------
// Mutations (Persist to local store AND Supabase when configured)
// ---------------------------------------------------------------------------

export async function saveBook(book: Book): Promise<Book> {
  const now = new Date().toISOString();
  const normalized: Book = {
    ...book,
    id: book.id || `book-${crypto.randomUUID().slice(0, 8)}`,
    updatedAt: now,
    createdAt: book.createdAt || now,
    formats: (book.formats ?? []).map((f, idx) => ({
      ...f,
      id: f.id || `fmt-${crypto.randomUUID().slice(0, 8)}`,
      bookId: book.id || "",
      sortOrder: f.sortOrder ?? idx + 1,
    })),
  };
  normalized.formats = normalized.formats.map((f) => ({
    ...f,
    bookId: normalized.id,
  }));

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      if (normalized.heroFeatured) {
        await supabase
          .from("books")
          .update({ hero_featured: false })
          .neq("id", normalized.id);
      }
      await supabase.from("books").upsert({
        id: normalized.id,
        slug: normalized.slug,
        title: normalized.title,
        subtitle: normalized.subtitle,
        author: normalized.author,
        genre_id: normalized.genreId || null,
        short_description: normalized.shortDescription,
        full_description: normalized.fullDescription,
        cover_image_url: normalized.coverImageUrl,
        cover_has_typography: normalized.coverHasTypography,
        gallery_images: normalized.galleryImages,
        base_price: normalized.formats[0]?.price ?? 0,
        currency: normalized.currency,
        isbn: normalized.isbn || null,
        pages: normalized.pages || null,
        language: normalized.language,
        published_date: normalized.publishedDate || null,
        publisher: normalized.publisher,
        dimensions: normalized.dimensions || null,
        weight: normalized.weight || null,
        key_themes: normalized.keyThemes,
        what_to_expect: normalized.whatToExpect,
        featured: normalized.featured,
        hero_featured: normalized.heroFeatured,
        status: normalized.status,
        sort_order: normalized.sortOrder,
        visual_theme: normalized.visualTheme,
        updated_at: now,
      });

      // Replace formats cleanly
      await supabase.from("book_formats").delete().eq("book_id", normalized.id);
      if (normalized.formats.length > 0) {
        await supabase.from("book_formats").insert(
          normalized.formats.map((f) => ({
            id: f.id,
            book_id: normalized.id,
            format_type: f.formatType,
            label: f.label,
            price: f.price,
            compare_at_price: f.compareAtPrice ?? null,
            sku: f.sku || null,
            inventory_count: f.inventoryCount,
            is_digital: f.isDigital,
            digital_file_path: f.digitalFilePath || null,
            is_available: f.isAvailable,
            sort_order: f.sortOrder,
          }))
        );
      }
      return normalized;
    }
  }

  const db = await readPersistentStore();
  if (normalized.heroFeatured) {
    db.books = db.books.map((b) =>
      b.id === normalized.id ? b : { ...b, heroFeatured: false }
    );
    db.siteSettings.hero.featuredBookId = normalized.id;
  } else if (db.siteSettings.hero.featuredBookId === normalized.id) {
    const nextHero = db.books.find((b) => b.id !== normalized.id && b.heroFeatured);
    db.siteSettings.hero.featuredBookId = nextHero?.id ?? null;
  }
  const existingIdx = db.books.findIndex((b) => b.id === normalized.id);
  if (existingIdx >= 0) {
    db.books[existingIdx] = normalized;
  } else {
    db.books.push(normalized);
  }
  await writePersistentStore(db);
  return normalized;
}

export async function deleteBookById(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("books").delete().eq("id", id);
      return true;
    }
  }
  const db = await readPersistentStore();
  const prevLen = db.books.length;
  db.books = db.books.filter((b) => b.id !== id);
  await writePersistentStore(db);
  return db.books.length < prevLen;
}

export async function saveGenre(genre: Genre): Promise<Genre> {
  const normalized: Genre = {
    ...genre,
    id: genre.id || `genre-${crypto.randomUUID().slice(0, 8)}`,
  };
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("genres").upsert({
        id: normalized.id,
        slug: normalized.slug,
        name: normalized.name,
        description: normalized.description,
        image_url: normalized.imageUrl || null,
        accent_color: normalized.accentColor,
        surface_color: normalized.surfaceColor,
        sort_order: normalized.sortOrder,
        is_visible: normalized.isVisible,
        updated_at: new Date().toISOString(),
      });
      return normalized;
    }
  }
  const db = await readPersistentStore();
  const idx = db.genres.findIndex((g) => g.id === normalized.id);
  if (idx >= 0) db.genres[idx] = normalized;
  else db.genres.push(normalized);
  await writePersistentStore(db);
  return normalized;
}

export async function reorderGenres(orderedIds: string[]): Promise<Genre[]> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await Promise.all(
        orderedIds.map((id, idx) =>
          supabase.from("genres").update({ sort_order: idx + 1 }).eq("id", id)
        )
      );
      const snap = await getStoreSnapshot();
      return snap.genres;
    }
  }
  const db = await readPersistentStore();
  db.genres = db.genres
    .map((g) => {
      const pos = orderedIds.indexOf(g.id);
      return pos >= 0 ? { ...g, sortOrder: pos + 1 } : g;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
  await writePersistentStore(db);
  return db.genres;
}

export async function deleteGenreById(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("genres").delete().eq("id", id);
      return true;
    }
  }
  const db = await readPersistentStore();
  const prev = db.genres.length;
  db.genres = db.genres.filter((g) => g.id !== id);
  db.books = db.books.map((b) => (b.genreId === id ? { ...b, genreId: null } : b));
  await writePersistentStore(db);
  return db.genres.length < prev;
}

export async function saveJournalPost(post: JournalPost): Promise<JournalPost> {
  const now = new Date().toISOString();
  const normalized: JournalPost = {
    ...post,
    id: post.id || `post-${crypto.randomUUID().slice(0, 8)}`,
    publishedAt: post.publishedAt || now,
    createdAt: post.createdAt || now,
    updatedAt: now,
  };
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("journal_posts").upsert({
        id: normalized.id,
        slug: normalized.slug,
        title: normalized.title,
        excerpt: normalized.excerpt,
        content: normalized.content,
        cover_image_url: normalized.coverImageUrl || null,
        author: normalized.author,
        category: normalized.category,
        reading_time_minutes: normalized.readingTimeMinutes,
        featured: normalized.featured,
        status: normalized.status,
        seo_title: normalized.seoTitle || null,
        seo_description: normalized.seoDescription || null,
        published_at: normalized.publishedAt,
        updated_at: now,
      });
      return normalized;
    }
  }
  const db = await readPersistentStore();
  const idx = db.journalPosts.findIndex((p) => p.id === normalized.id);
  if (idx >= 0) db.journalPosts[idx] = normalized;
  else db.journalPosts.unshift(normalized);
  await writePersistentStore(db);
  return normalized;
}

export async function deleteJournalPostById(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("journal_posts").delete().eq("id", id);
      return true;
    }
  }
  const db = await readPersistentStore();
  const prev = db.journalPosts.length;
  db.journalPosts = db.journalPosts.filter((p) => p.id !== id);
  await writePersistentStore(db);
  return db.journalPosts.length < prev;
}

export async function addReview(
  review: Omit<Review, "id" | "createdAt">
): Promise<Review> {
  const newReview: Review = {
    ...review,
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("reviews").insert({
        id: newReview.id,
        book_id: newReview.bookId || null,
        reviewer_name: newReview.reviewerName,
        reviewer_email: newReview.reviewerEmail || null,
        avatar_url: newReview.avatarUrl || null,
        rating: newReview.rating,
        title: newReview.title,
        comment: newReview.comment,
        verified_purchase: newReview.verifiedPurchase,
        featured_on_home: newReview.featuredOnHome,
        status: newReview.status,
      });
      return newReview;
    }
  }
  const db = await readPersistentStore();
  db.reviews.unshift(newReview);
  await writePersistentStore(db);
  return newReview;
}

export async function updateReview(
  id: string,
  patch: Partial<Pick<Review, "status" | "featuredOnHome" | "verifiedPurchase">>
): Promise<Review | null> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      const { data } = await supabase
        .from("reviews")
        .update({
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.featuredOnHome !== undefined
            ? { featured_on_home: patch.featuredOnHome }
            : {}),
          ...(patch.verifiedPurchase !== undefined
            ? { verified_purchase: patch.verifiedPurchase }
            : {}),
        })
        .eq("id", id)
        .select("*")
        .maybeSingle();
      if (!data) return null;
      return {
        id: data.id,
        bookId: data.book_id,
        reviewerName: data.reviewer_name,
        reviewerEmail: data.reviewer_email ?? undefined,
        avatarUrl: data.avatar_url ?? undefined,
        rating: data.rating,
        title: data.title ?? "",
        comment: data.comment,
        verifiedPurchase: Boolean(data.verified_purchase),
        featuredOnHome: Boolean(data.featured_on_home),
        status: data.status,
        createdAt: data.created_at,
      };
    }
  }
  const db = await readPersistentStore();
  const idx = db.reviews.findIndex((r) => r.id === id);
  if (idx < 0) return null;
  db.reviews[idx] = { ...db.reviews[idx], ...patch };
  await writePersistentStore(db);
  return db.reviews[idx];
}

export async function deleteReviewById(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("reviews").delete().eq("id", id);
      return true;
    }
  }
  const db = await readPersistentStore();
  const prev = db.reviews.length;
  db.reviews = db.reviews.filter((r) => r.id !== id);
  await writePersistentStore(db);
  return db.reviews.length < prev;
}

export async function createOrderRecord(order: Order): Promise<Order> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("orders").insert({
        id: order.id,
        order_number: order.orderNumber,
        customer_name: order.customerName,
        customer_email: order.customerEmail,
        customer_phone: order.customerPhone,
        shipping_address: order.shippingAddress,
        shipping_method: order.shippingMethod,
        shipping_fee: order.shippingFee,
        subtotal: order.subtotal,
        total: order.total,
        currency: order.currency,
        payment_method: order.paymentMethod,
        payment_status: order.paymentStatus,
        payment_reference: order.paymentReference || null,
        fulfillment_status: order.fulfillmentStatus,
        tracking_number: order.trackingNumber || null,
        tracking_url: order.trackingUrl || null,
        notes: order.notes || null,
      });
      await supabase.from("order_items").insert(
        order.items.map((item) => ({
          id: item.id,
          order_id: order.id,
          book_id: item.bookId || null,
          format_id: item.formatId || null,
          book_title: item.bookTitle,
          book_slug: item.bookSlug,
          format_label: item.formatLabel,
          format_type: item.formatType,
          is_digital: item.isDigital,
          unit_price: item.unitPrice,
          quantity: item.quantity,
          line_total: item.lineTotal,
        }))
      );
      // Decrement inventory for physical formats
      for (const item of order.items) {
        if (!item.isDigital && item.formatId) {
          const { data: fmt } = await supabase
            .from("book_formats")
            .select("inventory_count")
            .eq("id", item.formatId)
            .maybeSingle();
          if (fmt) {
            await supabase
              .from("book_formats")
              .update({
                inventory_count: Math.max(0, fmt.inventory_count - item.quantity),
              })
              .eq("id", item.formatId);
          }
        }
      }
      return order;
    }
  }

  const db = await readPersistentStore();
  // Decrement physical inventory atomically inside store update
  for (const item of order.items) {
    if (!item.isDigital) {
      const book = db.books.find((b) => b.id === item.bookId);
      const fmt = book?.formats.find((f) => f.id === item.formatId);
      if (fmt) {
        fmt.inventoryCount = Math.max(0, fmt.inventoryCount - item.quantity);
      }
    }
  }
  db.orders.unshift(order);
  await writePersistentStore(db);
  return order;
}

export async function updateOrderRecord(
  id: string,
  patch: Partial<
    Pick<
      Order,
      | "paymentStatus"
      | "fulfillmentStatus"
      | "trackingNumber"
      | "trackingUrl"
      | "paymentReference"
      | "notes"
    >
  >
): Promise<Order | null> {
  const now = new Date().toISOString();

  // Local store handling (plus issue digital download tokens when marked paid)
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase
        .from("orders")
        .update({
          ...(patch.paymentStatus !== undefined
            ? { payment_status: patch.paymentStatus }
            : {}),
          ...(patch.fulfillmentStatus !== undefined
            ? { fulfillment_status: patch.fulfillmentStatus }
            : {}),
          ...(patch.trackingNumber !== undefined
            ? { tracking_number: patch.trackingNumber || null }
            : {}),
          ...(patch.trackingUrl !== undefined
            ? { tracking_url: patch.trackingUrl || null }
            : {}),
          ...(patch.paymentReference !== undefined
            ? { payment_reference: patch.paymentReference || null }
            : {}),
          ...(patch.notes !== undefined ? { notes: patch.notes || null } : {}),
          updated_at: now,
        })
        .eq("id", id);

      if (patch.paymentStatus === "paid") {
        const snap = await getStoreSnapshot();
        const order = snap.orders.find((o) => o.id === id);
        if (order) {
          for (const item of order.items) {
            if (!item.isDigital) continue;
            const exists = order.digitalDownloads.some(
              (dl) => dl.orderItemId === item.id
            );
            if (!exists) {
              const book = snap.books.find((b) => b.id === item.bookId);
              const fmt = book?.formats.find((f) => f.id === item.formatId);
              await supabase.from("digital_downloads").insert({
                order_id: order.id,
                order_item_id: item.id,
                book_id: item.bookId || null,
                customer_email: order.customerEmail,
                file_path:
                  fmt?.digitalFilePath ||
                  `sample/${item.bookSlug}-preview.txt`,
                expires_at: new Date(
                  Date.now() + 30 * 24 * 60 * 60 * 1000
                ).toISOString(),
              });
            }
          }
        }
      }
      const updatedSnap = await getStoreSnapshot();
      return updatedSnap.orders.find((o) => o.id === id) ?? null;
    }
  }

  const db = await readPersistentStore();
  const idx = db.orders.findIndex((o) => o.id === id);
  if (idx < 0) return null;
  const current = db.orders[idx];
  const updated: Order = { ...current, ...patch, updatedAt: now };

  // Grant secure digital download tokens ONLY after payment is verified as paid
  if (updated.paymentStatus === "paid") {
    const existingItemIds = new Set(
      updated.digitalDownloads.map((d) => d.orderItemId)
    );
    for (const item of updated.items) {
      if (item.isDigital && !existingItemIds.has(item.id)) {
        const book = db.books.find((b) => b.id === item.bookId);
        const fmt = book?.formats.find((f) => f.id === item.formatId);
        updated.digitalDownloads.push({
          id: `dl-${crypto.randomUUID().slice(0, 8)}`,
          orderId: updated.id,
          orderItemId: item.id,
          bookId: item.bookId,
          bookTitle: item.bookTitle,
          customerEmail: updated.customerEmail,
          token: crypto.randomBytes(24).toString("hex"),
          filePath:
            fmt?.digitalFilePath || `sample/${item.bookSlug}-preview.txt`,
          downloadCount: 0,
          maxDownloads: 5,
          expiresAt: new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
          ).toISOString(),
        });
      }
    }
  }

  db.orders[idx] = updated;
  await writePersistentStore(db);
  return updated;
}

export async function findOrderByIdOrNumber(
  idOrNumber: string,
  email?: string
): Promise<Order | null> {
  const snap = await getStoreSnapshot();
  const found = snap.orders.find(
    (o) =>
      o.id === idOrNumber ||
      o.orderNumber.toLowerCase() === idOrNumber.toLowerCase()
  );
  if (!found) return null;
  if (email && found.customerEmail.toLowerCase() !== email.trim().toLowerCase()) {
    return null;
  }
  return found;
}

export async function consumeDigitalDownloadToken(token: string): Promise<{
  ok: boolean;
  error?: string;
  fileName?: string;
  filePath?: string;
  bookTitle?: string;
}> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      const { data: dl } = await supabase
        .from("digital_downloads")
        .select("*, orders(payment_status)")
        .eq("token", token)
        .maybeSingle();
      if (!dl) return { ok: false, error: "Invalid download link." };
      const paymentStatus = (dl.orders as { payment_status?: string } | null)?.payment_status;
      if (paymentStatus !== "paid") {
        return { ok: false, error: "Payment verification required before download." };
      }
      if (new Date(dl.expires_at).getTime() < Date.now()) {
        return { ok: false, error: "This download link has expired." };
      }
      if (dl.download_count >= dl.max_downloads) {
        return { ok: false, error: "Maximum download limit reached." };
      }
      await supabase
        .from("digital_downloads")
        .update({ download_count: dl.download_count + 1 })
        .eq("id", dl.id);
      return {
        ok: true,
        filePath: dl.file_path,
        fileName: path.basename(dl.file_path),
      };
    }
  }

  const db = await readPersistentStore();
  for (const order of db.orders) {
    const dl = order.digitalDownloads.find((d) => d.token === token);
    if (dl) {
      if (order.paymentStatus !== "paid") {
        return {
          ok: false,
          error: "Payment has not been verified for this order yet.",
        };
      }
      if (new Date(dl.expiresAt).getTime() < Date.now()) {
        return { ok: false, error: "This download link has expired." };
      }
      if (dl.downloadCount >= dl.maxDownloads) {
        return {
          ok: false,
          error: "Maximum download count reached. Contact support for a reset.",
        };
      }
      dl.downloadCount += 1;
      await writePersistentStore(db);
      return {
        ok: true,
        filePath: dl.filePath,
        fileName: path.basename(dl.filePath),
        bookTitle: dl.bookTitle,
      };
    }
  }
  return { ok: false, error: "Download token not found." };
}

export async function addNewsletterSubscriber(
  email: string,
  name?: string
): Promise<{ subscriber: NewsletterSubscriber; alreadyExists: boolean }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      const { data: existing } = await supabase
        .from("newsletter_subscribers")
        .select("*")
        .eq("email", normalizedEmail)
        .maybeSingle();
      if (existing) {
        return {
          alreadyExists: true,
          subscriber: {
            id: existing.id,
            email: existing.email,
            name: existing.name ?? undefined,
            status: existing.status,
            subscribedAt: existing.subscribed_at,
          },
        };
      }
      const id = `sub-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      await supabase.from("newsletter_subscribers").insert({
        id,
        email: normalizedEmail,
        name: name || null,
        status: "active",
        subscribed_at: now,
      });
      return {
        alreadyExists: false,
        subscriber: { id, email: normalizedEmail, name, status: "active", subscribedAt: now },
      };
    }
  }

  const db = await readPersistentStore();
  const existing = db.newsletterSubscribers.find(
    (s) => s.email.toLowerCase() === normalizedEmail
  );
  if (existing) {
    return { subscriber: existing, alreadyExists: true };
  }
  const subscriber: NewsletterSubscriber = {
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    email: normalizedEmail,
    name: name?.trim() || undefined,
    status: "active",
    subscribedAt: new Date().toISOString(),
  };
  db.newsletterSubscribers.unshift(subscriber);
  await writePersistentStore(db);
  return { subscriber, alreadyExists: false };
}

export async function deleteSubscriberById(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("newsletter_subscribers").delete().eq("id", id);
      return true;
    }
  }
  const db = await readPersistentStore();
  const prev = db.newsletterSubscribers.length;
  db.newsletterSubscribers = db.newsletterSubscribers.filter((s) => s.id !== id);
  await writePersistentStore(db);
  return db.newsletterSubscribers.length < prev;
}

export async function addContactMessage(
  msg: Omit<ContactMessage, "id" | "isRead" | "createdAt">
): Promise<ContactMessage> {
  const newMsg: ContactMessage = {
    ...msg,
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("contact_messages").insert({
        id: newMsg.id,
        name: newMsg.name,
        email: newMsg.email,
        subject: newMsg.subject,
        message: newMsg.message,
        is_read: false,
      });
      return newMsg;
    }
  }
  const db = await readPersistentStore();
  db.contactMessages.unshift(newMsg);
  await writePersistentStore(db);
  return newMsg;
}

export async function markMessageRead(
  id: string,
  isRead: boolean
): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("contact_messages").update({ is_read: isRead }).eq("id", id);
      return;
    }
  }
  const db = await readPersistentStore();
  const msg = db.contactMessages.find((m) => m.id === id);
  if (msg) {
    msg.isRead = isRead;
    await writePersistentStore(db);
  }
}

export async function saveSiteSettings(
  settings: SiteSettings
): Promise<SiteSettings> {
  const updated: SiteSettings = {
    ...settings,
    updatedAt: new Date().toISOString(),
  };
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("site_settings").upsert({
        id: "default",
        brand_name: updated.brandName,
        brand_tagline: updated.brandTagline,
        author_name: updated.authorName,
        author_portrait_url: updated.authorPortraitUrl,
        contact_email: updated.contactEmail,
        location: updated.location,
        currency: updated.currency,
        currency_symbol: updated.currencySymbol,
        hero: updated.hero,
        author_intro: updated.authorIntro,
        author_profile: updated.authorProfile,
        homepage_sections: updated.homepageSections,
        social_links: updated.socialLinks,
        shipping_methods: updated.shippingMethods,
        payment_config: { paymentMethods: updated.paymentMethods },
        updated_at: updated.updatedAt,
      });
      return updated;
    }
  }
  const db = await readPersistentStore();
  db.siteSettings = updated;
  await writePersistentStore(db);
  return updated;
}

export function getEbooksBaseDir(): string {
  ensureDirs();
  return EBOOKS_DIR;
}

export function getUploadsBaseDir(): string {
  ensureDirs();
  return UPLOADS_DIR;
}
