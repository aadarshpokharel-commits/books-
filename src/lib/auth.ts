import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseServerClient } from "./supabase/server";
import { isKvConfigured, kvExists, kvSetJson } from "./kv";

export const SESSION_COOKIE_NAME = "ae_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours idle/max-age for admin security
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const REVOKED_FILE = IS_SERVERLESS
  ? path.join("/tmp", "authors-edition", "revoked-sessions.json")
  : path.join(process.cwd(), "data", "revoked-sessions.json");

const globalForAuth = globalThis as typeof globalThis & {
  __aeRevokedTokens?: Set<string>;
};

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  return crypto
    .createHash("sha256")
    .update(`authors-edition-local-${process.cwd()}`)
    .digest("hex");
}

function getExpectedAdminCredentials(): { email: string; password: string } {
  return {
    email: (process.env.ADMIN_EMAIL || "author@authorsedition.com").toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "AuthorsEdition2026!",
  };
}

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
}

function readRevokedTokens(): Set<string> {
  const mem = globalForAuth.__aeRevokedTokens ?? new Set<string>();
  try {
    if (fs.existsSync(REVOKED_FILE)) {
      const arr = JSON.parse(fs.readFileSync(REVOKED_FILE, "utf8"));
      if (Array.isArray(arr)) {
        for (const item of arr) mem.add(String(item));
      }
    }
  } catch {
    // ignore
  }
  globalForAuth.__aeRevokedTokens = mem;
  return mem;
}

async function isTokenRevoked(jti: string): Promise<boolean> {
  if (readRevokedTokens().has(jti)) return true;
  if (isKvConfigured()) {
    try {
      return await kvExists(`ae:revoked:${jti}`);
    } catch {
      return false;
    }
  }
  return false;
}

async function revokeLocalTokenJti(jti: string): Promise<void> {
  const set = readRevokedTokens();
  set.add(jti);
  globalForAuth.__aeRevokedTokens = set;
  if (isKvConfigured()) {
    try {
      await kvSetJson(`ae:revoked:${jti}`, { revokedAt: Date.now() }, Math.ceil(SESSION_TTL_MS / 1000));
    } catch {
      // fall through
    }
  }
  try {
    const dir = path.dirname(REVOKED_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const trimmed = Array.from(set).slice(-500);
    fs.writeFileSync(REVOKED_FILE, JSON.stringify(trimmed), "utf8");
  } catch {
    // ignore
  }
}

export interface AdminSession {
  authenticated: boolean;
  userId?: string;
  email: string;
  mode: "supabase" | "local";
  mfaVerified: boolean;
  mfaEnrolled: boolean;
}

export type AdminAccessState =
  | { status: "authenticated_admin"; session: AdminSession }
  | { status: "mfa_required"; email: string; mode: "supabase" }
  | { status: "authenticated_non_admin"; email: string }
  | { status: "unauthenticated" };

export function createLocalSessionToken(email: string): { token: string; jti: string } {
  const jti = crypto.randomBytes(16).toString("hex");
  const payload = Buffer.from(
    JSON.stringify({
      email,
      jti,
      exp: Date.now() + SESSION_TTL_MS,
      role: "admin",
    })
  ).toString("base64url");
  const sig = signPayload(payload);
  return { token: `${payload}.${sig}`, jti };
}

export function verifyLocalSessionToken(
  token: string
): { email: string; jti: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = signPayload(payload);
  if (!timingSafeEqualString(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      parsed.role !== "admin" ||
      typeof parsed.exp !== "number" ||
      typeof parsed.jti !== "string"
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (readRevokedTokens().has(parsed.jti)) return null;
    return { email: String(parsed.email), jti: parsed.jti };
  } catch {
    return null;
  }
}

/**
 * Full server-side access state check distinguishing:
 *  - unauthenticated
 *  - authenticated_non_admin (redirects to /unauthorized)
 *  - mfa_required (admin enrolled TOTP factor, must complete AAL2 challenge)
 *  - authenticated_admin (full authorized access)
 */
export async function getAdminAccessState(): Promise<AdminAccessState> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { status: "unauthenticated" };

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { status: "unauthenticated" };

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, email")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "admin") {
      return {
        status: "authenticated_non_admin",
        email: profile?.email || user.email || "unknown",
      };
    }

    // Enforce MFA AAL2 whenever the admin has a verified TOTP factor enrolled
    const { data: factorsData } = await supabase.auth.mfa.listFactors();
    const verifiedTotp = (factorsData?.totp ?? []).filter(
      (f) => f.status === "verified"
    );
    const { data: aalData } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (
      verifiedTotp.length > 0 &&
      aalData?.currentLevel !== "aal2"
    ) {
      return {
        status: "mfa_required",
        email: profile.email || user.email || "",
        mode: "supabase",
      };
    }

    return {
      status: "authenticated_admin",
      session: {
        authenticated: true,
        userId: user.id,
        email: profile.email || user.email || "",
        mode: "supabase",
        mfaEnrolled: verifiedTotp.length > 0,
        mfaVerified: aalData?.currentLevel === "aal2",
      },
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return { status: "unauthenticated" };
  const verified = verifyLocalSessionToken(token);
  if (!verified) return { status: "unauthenticated" };
  if (await isTokenRevoked(verified.jti)) return { status: "unauthenticated" };

  return {
    status: "authenticated_admin",
    session: {
      authenticated: true,
      email: verified.email,
      mode: "local",
      mfaEnrolled: false,
      mfaVerified: false,
    },
  };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const state = await getAdminAccessState();
  return state.status === "authenticated_admin" ? state.session : null;
}

export async function verifyAndCreateAdminSession(
  email: string,
  password: string,
  options?: { secureCookie?: boolean }
): Promise<{
  ok: boolean;
  error?: string;
  mode: "supabase" | "local";
  requiresMfa?: boolean;
  unauthorizedRole?: boolean;
  userId?: string;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { ok: false, error: "Supabase client unavailable.", mode: "supabase" };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) {
      return {
        ok: false,
        error: "Invalid email or password.",
        mode: "supabase",
      };
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (!profile || profile.role !== "admin") {
      // Keep non-admin signed in briefly OR return unauthorized flag so caller redirects to /unauthorized
      return {
        ok: false,
        unauthorizedRole: true,
        error: "This account does not have administrator permissions.",
        mode: "supabase",
      };
    }

    const { data: factorsData } = await supabase.auth.mfa.listFactors();
    const verifiedTotp = (factorsData?.totp ?? []).filter(
      (f) => f.status === "verified"
    );
    if (verifiedTotp.length > 0) {
      return {
        ok: true,
        requiresMfa: true,
        userId: data.user.id,
        mode: "supabase",
      };
    }
    return { ok: true, userId: data.user.id, mode: "supabase" };
  }

  const expected = getExpectedAdminCredentials();
  const emailOk = timingSafeEqualString(email.trim().toLowerCase(), expected.email);
  const passOk = timingSafeEqualString(password, expected.password);

  if (!emailOk || !passOk) {
    return { ok: false, error: "Invalid email or password.", mode: "local" };
  }

  const { token } = createLocalSessionToken(expected.email);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      options?.secureCookie ??
      process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ??
      false,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });

  return { ok: true, mode: "local" };
}

/**
 * Globally invalidates the current session on logout (Supabase global signOut
 * or local JTI revocation list + cookie clear).
 */
export async function clearAdminSession(): Promise<string | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      await supabase.auth.signOut({ scope: "global" });
      return user?.email ?? null;
    }
    return null;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  let email: string | null = null;
  if (token) {
    const verified = verifyLocalSessionToken(token);
    if (verified) {
      email = verified.email;
      await revokeLocalTokenJti(verified.jti);
    }
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return email;
}

export function isUsingLocalDefaultPassword(): boolean {
  return !isSupabaseConfigured() && !process.env.ADMIN_PASSWORD;
}

/**
 * Extracts client IP safely for rate limiting & audit logging.
 */
export function getRequestClientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return headers.get("x-real-ip") || "unknown";
}

/**
 * Same-origin CSRF guard for state-changing admin API requests.
 */
export function isTrustedSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser CLI/server requests
  const host = req.headers.get("host");
  if (!host) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === host.toLowerCase();
  } catch {
    return false;
  }
}
