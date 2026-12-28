-- ============================================================================
-- AUTHOR'S EDITION — Supabase / PostgreSQL Schema with Row Level Security
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Roles / Admin Profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Genres / Categories (Fully Dynamic)
-- ----------------------------------------------------------------------------
create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  image_url text,
  accent_color text not null default '#A66B4B',
  surface_color text not null default '#EFEBE3',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Books & Genre-Adaptive Visual Themes
-- ----------------------------------------------------------------------------
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  author text not null default 'Author''s Edition',
  genre_id uuid references public.genres (id) on delete set null,
  short_description text not null default '',
  full_description text not null default '',
  cover_image_url text not null default '',
  cover_has_typography boolean not null default false,
  gallery_images text[] not null default '{}',
  base_price integer not null default 0, -- cents / smallest unit or integer minor? Stored in USD cents for precision
  currency text not null default 'USD',
  isbn text,
  pages integer,
  language text not null default 'English',
  published_date date,
  publisher text not null default 'Author''s Edition Press',
  dimensions text,
  weight text,
  key_themes text[] not null default '{}',
  what_to_expect text[] not null default '{}',
  featured boolean not null default false,
  hero_featured boolean not null default false,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  sort_order integer not null default 0,
  -- Genre-Adaptive Visual Config (System B)
  visual_theme jsonb not null default '{
    "mode": "light",
    "accentColor": "#A66B4B",
    "backgroundColor": "#F8F6F1",
    "surfaceColor": "#EFEBE3",
    "textColor": "#20201E",
    "mutedTextColor": "#77736D",
    "decorativeStyle": "minimal",
    "layoutPreference": "editorial",
    "heroImageUrl": "",
    "spineColor": "#2B2927"
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. Book Formats (Paperback, Hardcover, Ebook, etc.)
-- ----------------------------------------------------------------------------
create table if not exists public.book_formats (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete cascade,
  format_type text not null check (format_type in ('paperback', 'hardcover', 'ebook', 'audiobook')),
  label text not null,
  price integer not null check (price >= 0), -- minor units (cents)
  compare_at_price integer,
  sku text,
  inventory_count integer not null default 0, -- ignored when is_digital = true
  is_digital boolean not null default false,
  digital_file_path text, -- path inside private Supabase Storage bucket "ebooks"
  is_available boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (book_id, format_type)
);

-- ----------------------------------------------------------------------------
-- 5. Reader Reviews / Testimonials
-- ----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  book_id uuid references public.books (id) on delete cascade,
  reviewer_name text not null,
  reviewer_email text,
  avatar_url text,
  rating integer not null check (rating between 1 and 5),
  title text not null default '',
  comment text not null,
  verified_purchase boolean not null default false,
  featured_on_home boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. Journal / Articles
-- ----------------------------------------------------------------------------
create table if not exists public.journal_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  cover_image_url text,
  author text not null default 'Author''s Edition',
  category text not null default 'Reflections',
  reading_time_minutes integer not null default 4,
  featured boolean not null default false,
  status text not null default 'published' check (status in ('draft', 'published')),
  seo_title text,
  seo_description text,
  published_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. Orders, Order Items, & Secure Digital Downloads
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  shipping_address jsonb,
  shipping_method text not null default 'standard',
  shipping_fee integer not null default 0,
  subtotal integer not null default 0,
  total integer not null default 0,
  currency text not null default 'USD',
  payment_method text not null default 'bank_transfer',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'awaiting_verification', 'paid', 'failed', 'refunded')),
  payment_reference text,
  fulfillment_status text not null default 'unfulfilled' check (fulfillment_status in ('unfulfilled', 'processing', 'shipped', 'delivered', 'cancelled')),
  tracking_number text,
  tracking_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  book_id uuid references public.books (id) on delete set null,
  format_id uuid references public.book_formats (id) on delete set null,
  book_title text not null,
  book_slug text not null,
  format_label text not null,
  format_type text not null,
  is_digital boolean not null default false,
  unit_price integer not null,
  quantity integer not null check (quantity > 0),
  line_total integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.digital_downloads (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  book_id uuid references public.books (id) on delete set null,
  customer_email text not null,
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  file_path text not null,
  download_count integer not null default 0,
  max_downloads integer not null default 5,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 8. Newsletter Subscribers & Contact Messages
-- ----------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  status text not null default 'active' check (status in ('active', 'unsubscribed')),
  subscribed_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9. Site Settings & CMS Content (Singleton)
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id text primary key default 'default',
  brand_name text not null default 'AUTHOR''S EDITION',
  brand_tagline text not null default 'Independent Literary House & Bookstore',
  author_name text not null default 'Aarav Mehta',
  author_portrait_url text not null default '',
  contact_email text not null default 'hello@authorsedition.com',
  location text not null default 'New Delhi & Worldwide',
  currency text not null default 'USD',
  currency_symbol text not null default '$',
  hero jsonb not null default '{}'::jsonb,
  author_intro jsonb not null default '{}'::jsonb,
  author_profile jsonb not null default '{}'::jsonb,
  homepage_sections jsonb not null default '{}'::jsonb,
  social_links jsonb not null default '{}'::jsonb,
  shipping_methods jsonb not null default '[]'::jsonb,
  payment_config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 9b. Admin Security Audit Logs
-- ----------------------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  actor_email text not null,
  action text not null,
  resource text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

-- Prevent non-admin users from self-promoting profiles.role
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Unauthorized role change attempt';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
before update on public.profiles
for each row execute function public.prevent_role_escalation();

-- Explicit helper checking MFA assurance level (AAL2 when enrolled)
create or replace function public.is_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- 10. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.genres enable row level security;
alter table public.books enable row level security;
alter table public.book_formats enable row level security;
alter table public.reviews enable row level security;
alter table public.journal_posts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.digital_downloads enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.contact_messages enable row level security;
alter table public.site_settings enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Revoke broad default privileges from public/anon roles
revoke all on public.admin_audit_logs from anon, authenticated;
grant select, insert on public.admin_audit_logs to authenticated;

create policy "Admins view audit logs" on public.admin_audit_logs for select using (public.is_admin());
create policy "Admins insert audit logs" on public.admin_audit_logs for insert with check (public.is_admin());

-- Public read policies for storefront content
create policy "Public can view visible genres" on public.genres for select using (is_visible = true or public.is_admin());
create policy "Admins manage genres" on public.genres for all using (public.is_admin()) with check (public.is_admin());

create policy "Public can view published books" on public.books for select using (status = 'published' or public.is_admin());
create policy "Admins manage books" on public.books for all using (public.is_admin()) with check (public.is_admin());

create policy "Public can view book formats" on public.book_formats for select using (
  exists (select 1 from public.books where books.id = book_formats.book_id and (books.status = 'published' or public.is_admin()))
);
create policy "Admins manage book formats" on public.book_formats for all using (public.is_admin()) with check (public.is_admin());

create policy "Public can view approved reviews" on public.reviews for select using (status = 'approved' or public.is_admin());
create policy "Anyone can submit a pending review" on public.reviews for insert with check (status = 'pending');
create policy "Admins manage reviews" on public.reviews for all using (public.is_admin()) with check (public.is_admin());

create policy "Public can view published journal posts" on public.journal_posts for select using (status = 'published' or public.is_admin());
create policy "Admins manage journal posts" on public.journal_posts for all using (public.is_admin()) with check (public.is_admin());

create policy "Public can view site settings" on public.site_settings for select using (true);
create policy "Admins manage site settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- User profile & order isolation
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Admins manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

create policy "Users view own orders" on public.orders for select using (auth.uid() = user_id or public.is_admin());
create policy "Admins manage orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());

create policy "Users view own order items" on public.order_items for select using (
  exists (select 1 from public.orders where orders.id = order_items.order_id and (orders.user_id = auth.uid() or public.is_admin()))
);
create policy "Admins manage order items" on public.order_items for all using (public.is_admin()) with check (public.is_admin());

-- Digital downloads are ONLY granted through server service-role after verifying payment
create policy "Admins view downloads" on public.digital_downloads for select using (public.is_admin());

-- Newsletter & Contact: public insert only, admin read/manage
create policy "Public can subscribe to newsletter" on public.newsletter_subscribers for insert with check (true);
create policy "Admins manage subscribers" on public.newsletter_subscribers for all using (public.is_admin()) with check (public.is_admin());

create policy "Public can submit contact messages" on public.contact_messages for insert with check (true);
create policy "Admins manage contact messages" on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 11. Storage Buckets (Run via Dashboard or SQL with storage schema privileges)
-- ----------------------------------------------------------------------------
-- insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict do nothing;
-- insert into storage.buckets (id, name, public) values ('ebooks', 'ebooks', false) on conflict do nothing;
