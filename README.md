# AUTHOR'S EDITION — Independent Author Portfolio & Universal Bookstore

A genre-independent editorial author portfolio and full-stack online bookstore built with **Next.js App Router**, **React**, **TypeScript**, **Tailwind CSS**, **Motion for React**, **React Hook Form + Zod**, and **Supabase** (PostgreSQL, Auth, MFA/TOTP, Storage, and Row Level Security).

## Architecture Overview

- **Public Storefront (`CLIENTDOMAIN.com`):** Warm ivory (`#F8F6F1`), soft warm beige (`#EFEBE3`), charcoal (`#20201E`), muted terracotta (`#A66B4B`), soft bronze (`#B59A72`) with zero admin login links or dashboard navigation anywhere on public pages.
- **Dedicated Admin Subdomain (`manage.CLIENTDOMAIN.com`):** Protected by `src/middleware.ts`, server-side authorization (`getAdminAccessState()`), Supabase Auth + MFA (TOTP AAL2), rate limiting, session revocation, audit logging, and PostgreSQL Row Level Security (RLS). Both apps share the exact same database and backend API layer so administrator edits immediately reflect on the public website.

## Security Model

- Zero public admin registration or signup endpoints.
- Zero admin links or dashboard navigation on any public page, header, mobile menu, footer, or account page.
- `ADMIN_HOST=manage.CLIENTDOMAIN.com` routes `manage.CLIENTDOMAIN.com` exclusively to `/admin/*` and returns `404` for direct `/admin*` requests on the public domain.
- URL isolation is defense-in-depth only — **every** admin Server Component and `/api/admin/**` route strictly verifies authentication, `profiles.role === 'admin'`, and MFA assurance level (`aal2` when enrolled) on the server.
- Unauthenticated visitors redirect to `/admin/login` (or `/login` on subdomain).
- Authenticated non-admin accounts redirect to `/admin/unauthorized`.
- Logout revokes the session globally (`signOut({ scope: "global" })` in Supabase mode; `jti` revocation list + cookie clear in local mode).
- Sliding-window brute-force rate limiting returns `429 Too Many Requests` with `Retry-After` after 5 failed login attempts in 15 minutes.
- Same-origin CSRF guard blocks cross-origin state-changing requests to admin APIs.
- All admin responses include `X-Robots-Tag: noindex, nofollow, noarchive`, `Cache-Control: no-store`, `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer`.
- Service-role keys (`SUPABASE_SERVICE_ROLE_KEY`) and `SESSION_SECRET` never appear in any client component.

## Production Deployment Setup

1. Copy `.env.example` to `.env.local` (or hosting environment variables) and set:
   - `NEXT_PUBLIC_SITE_URL=https://CLIENTDOMAIN.com`
   - `ADMIN_HOST=manage.CLIENTDOMAIN.com`
   - `NEXT_PUBLIC_ADMIN_URL=https://manage.CLIENTDOMAIN.com`
   - `ENFORCE_ADMIN_SUBDOMAIN=true`
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor to create tables, Row Level Security policies, role-escalation protection triggers, and `admin_audit_logs`.
3. Create Storage buckets:
   - `media` (public) — book covers, portraits, genre & journal imagery.
   - `ebooks` (private) — downloadable editions served strictly via signed URLs after verified payment.
4. Provision your initial administrator account securely via CLI:
   ```bash
   ADMIN_EMAIL=author@CLIENTDOMAIN.com ADMIN_PASSWORD="StrongUniquePassword!" node scripts/create-admin.mjs
   ```
5. Attach both `CLIENTDOMAIN.com` and `manage.CLIENTDOMAIN.com` DNS records to this deployment.
6. Sign in at `https://manage.CLIENTDOMAIN.com`, open **Security & 2FA**, and enroll an authenticator app (TOTP).

## Local Development Mode

Without Supabase env vars configured, the app runs against `data/store.json` (same shared store for storefront and admin):
- Storefront: `http://localhost:3000`
- Local Admin (when `ADMIN_HOST` is unset): `http://localhost:3000/admin` (or test subdomain isolation with `ADMIN_HOST=manage.localhost:3000` and `http://manage.localhost:3000`).
- Local fallback password is `ADMIN_PASSWORD` from `.env.local` (defaults to `AuthorsEdition2026!` only when unset locally).
