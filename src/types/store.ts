export type BookFormatType = "paperback" | "hardcover" | "ebook" | "audiobook";

export type BookStatus = "draft" | "published" | "archived";

export type DecorativeStyle =
  | "minimal"
  | "editorial"
  | "atmospheric"
  | "geometric"
  | "warm";

export type LayoutPreference = "editorial" | "immersive" | "classic";

export interface BookVisualTheme {
  mode: "light" | "dark";
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  decorativeStyle: DecorativeStyle;
  layoutPreference: LayoutPreference;
  heroImageUrl?: string;
  spineColor: string;
}

export interface BookFormat {
  id: string;
  bookId: string;
  formatType: BookFormatType;
  label: string;
  price: number; // stored in minor units (cents)
  compareAtPrice?: number | null;
  sku?: string;
  inventoryCount: number;
  isDigital: boolean;
  digitalFilePath?: string | null;
  isAvailable: boolean;
  sortOrder: number;
}

export interface Genre {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  accentColor: string;
  surfaceColor: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface Book {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  genreId: string | null;
  shortDescription: string;
  fullDescription: string;
  coverImageUrl: string;
  coverHasTypography: boolean;
  galleryImages: string[];
  currency: string;
  isbn?: string;
  pages?: number | null;
  language: string;
  publishedDate?: string;
  publisher: string;
  dimensions?: string;
  weight?: string;
  keyThemes: string[];
  whatToExpect: string[];
  featured: boolean;
  heroFeatured: boolean;
  status: BookStatus;
  sortOrder: number;
  visualTheme: BookVisualTheme;
  formats: BookFormat[];
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  bookId: string | null;
  bookTitle?: string;
  reviewerName: string;
  reviewerEmail?: string;
  avatarUrl?: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  featuredOnHome: boolean;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface JournalPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  author: string;
  category: string;
  readingTimeMinutes: number;
  featured: boolean;
  status: "draft" | "published";
  seoTitle?: string;
  seoDescription?: string;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingAddress {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  id: string;
  bookId: string;
  formatId: string;
  bookTitle: string;
  bookSlug: string;
  formatLabel: string;
  formatType: BookFormatType;
  isDigital: boolean;
  coverImageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export type PaymentStatus =
  | "pending"
  | "awaiting_verification"
  | "paid"
  | "failed"
  | "refunded";

export type FulfillmentStatus =
  | "unfulfilled"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface DigitalDownloadGrant {
  id: string;
  orderId: string;
  orderItemId: string;
  bookId: string;
  bookTitle: string;
  customerEmail: string;
  token: string;
  filePath: string;
  downloadCount: number;
  maxDownloads: number;
  expiresAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress | null;
  shippingMethod: string;
  shippingMethodLabel: string;
  shippingFee: number;
  subtotal: number;
  total: number;
  currency: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  fulfillmentStatus: FulfillmentStatus;
  trackingNumber?: string;
  trackingUrl?: string;
  notes?: string;
  items: OrderItem[];
  digitalDownloads: DigitalDownloadGrant[];
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  status: "active" | "unsubscribed";
  subscribedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ShippingMethodOption {
  id: string;
  label: string;
  description: string;
  fee: number; // minor units (cents)
  estimatedDays: string;
  enabled: boolean;
}

export interface PaymentMethodConfig {
  id: string;
  label: string;
  description: string;
  instructions: string;
  enabled: boolean;
  requiresGatewayEnv?: string;
}

export interface SiteSettings {
  brandName: string;
  brandTagline: string;
  authorName: string;
  authorPortraitUrl: string;
  contactEmail: string;
  location: string;
  currency: string;
  currencySymbol: string;
  hero: {
    eyebrow: string;
    headlineLine1: string;
    headlineLine2: string;
    description: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
    featuredBookId: string | null;
    editorialImageUrl: string;
  };
  authorIntro: {
    eyebrow: string;
    heading: string;
    shortBio: string;
    philosophy: string;
    portraitUrl?: string;
    publishedCountOverride?: number | null;
    ctaLabel: string;
  };
  authorProfile: {
    role: string;
    profilePictureUrl?: string;
    fullBio: string[];
    education: { institution: string; degree: string; period: string; note: string }[];
    philosophyHeading: string;
    philosophyBody: string;
    achievements: { year: string; title: string; detail: string }[];
    mediaAppearances: { outlet: string; title: string; year: string; url?: string }[];
  };
  homepageSections: {
    featuredHeading: string;
    collectionHeading: string;
    collectionSubheading: string;
    genresHeading: string;
    journalHeading: string;
    journalSubheading: string;
    reviewsHeading: string;
    reviewsSubheading: string;
    newsletterHeading: string;
    newsletterDescription: string;
  };
  socialLinks: {
    instagram: string;
    twitter: string;
    linkedin: string;
    goodreads: string;
    youtube: string;
  };
  shippingMethods: ShippingMethodOption[];
  paymentMethods: PaymentMethodConfig[];
  updatedAt: string;
}

export interface StoreDatabase {
  genres: Genre[];
  books: Book[];
  reviews: Review[];
  journalPosts: JournalPost[];
  orders: Order[];
  newsletterSubscribers: NewsletterSubscriber[];
  contactMessages: ContactMessage[];
  siteSettings: SiteSettings;
}

export interface CartItem {
  bookId: string;
  bookSlug: string;
  title: string;
  author: string;
  coverImageUrl: string;
  coverHasTypography: boolean;
  spineColor: string;
  accentColor: string;
  formatId: string;
  formatType: BookFormatType;
  formatLabel: string;
  unitPrice: number;
  isDigital: boolean;
  quantity: number;
  maxStock: number;
}
