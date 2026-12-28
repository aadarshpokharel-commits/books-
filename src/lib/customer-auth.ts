import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import { isKvConfigured, kvGetJson, kvSetJson } from "./kv";
import { normalizeGmail } from "./gmail";

export const CUSTOMER_COOKIE_NAME = "ae_customer_session";
const CUSTOMER_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const KV_CUSTOMERS_KEY = "authors-edition:customers:v1";

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const CUSTOMERS_FILE = IS_SERVERLESS
  ? path.join("/tmp", "authors-edition", "customers.json")
  : path.join(process.cwd(), "data", "customers.json");

const globalForCustomers = globalThis as typeof globalThis & {
  __aeCustomers?: CustomerRecord[];
};

export interface CustomerRecord {
  id: string;
  fullName: string;
  email: string; // strictly lowercase @gmail.com
  passwordHash: string; // salt:scryptHex
  createdAt: string;
  lastLoginAt: string;
}

export interface CustomerSession {
  customerId: string;
  fullName: string;
  email: string;
}

function getCustomerSecret(): string {
  const base =
    process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
      ? process.env.SESSION_SECRET
      : `authors-edition-customer-${process.cwd()}`;
  return crypto
    .createHash("sha256")
    .update(`customer-namespace:${base}`)
    .digest("hex");
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function signToken(payload: string): string {
  return crypto
    .createHmac("sha256", getCustomerSecret())
    .update(payload)
    .digest("base64url");
}

function createCustomerSessionToken(customer: CustomerRecord): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: customer.id,
      email: customer.email,
      name: customer.fullName,
      role: "customer",
      exp: Date.now() + CUSTOMER_SESSION_TTL_MS,
    })
  ).toString("base64url");
  return `${payload}.${signToken(payload)}`;
}

function verifyCustomerSessionToken(token: string): CustomerSession | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = signToken(payload);
  const bufA = Buffer.from(sig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      parsed.role !== "customer" ||
      typeof parsed.sub !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return {
      customerId: parsed.sub,
      email: parsed.email,
      fullName: String(parsed.name || ""),
    };
  } catch {
    return null;
  }
}

async function readCustomers(): Promise<CustomerRecord[]> {
  if (isKvConfigured()) {
    try {
      const list = await kvGetJson<CustomerRecord[]>(KV_CUSTOMERS_KEY);
      if (Array.isArray(list)) {
        globalForCustomers.__aeCustomers = list;
        return list;
      }
      return [];
    } catch {
      // fall through
    }
  }
  try {
    if (fs.existsSync(CUSTOMERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CUSTOMERS_FILE, "utf8"));
      if (Array.isArray(parsed)) {
        globalForCustomers.__aeCustomers = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return globalForCustomers.__aeCustomers ?? [];
}

async function writeCustomers(list: CustomerRecord[]): Promise<void> {
  globalForCustomers.__aeCustomers = list;
  if (isKvConfigured()) {
    await kvSetJson(KV_CUSTOMERS_KEY, list);
    return;
  }
  try {
    const dir = path.dirname(CUSTOMERS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(list, null, 2), "utf8");
  } catch {
    // keep in memory on read-only fs
  }
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyCustomerSessionToken(token);
}

export async function setCustomerSessionCookie(
  customer: CustomerRecord,
  secureCookie?: boolean
): Promise<void> {
  const token = createCustomerSessionToken(customer);
  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      secureCookie ??
      process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ??
      false,
    path: "/",
    maxAge: CUSTOMER_SESSION_TTL_MS / 1000,
  });
}

export async function clearCustomerSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function registerCustomer(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{ ok: boolean; error?: string; customer?: CustomerRecord }> {
  const email = normalizeGmail(input.email);
  const list = await readCustomers();
  if (list.some((c) => c.email === email)) {
    return {
      ok: false,
      error: "An account with this Gmail already exists. Please sign in instead.",
    };
  }
  const now = new Date().toISOString();
  const customer: CustomerRecord = {
    id: `cust-${crypto.randomUUID().slice(0, 10)}`,
    fullName: input.fullName.trim(),
    email,
    passwordHash: hashPassword(input.password),
    createdAt: now,
    lastLoginAt: now,
  };
  await writeCustomers([customer, ...list]);
  return { ok: true, customer };
}

export async function authenticateCustomer(input: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; error?: string; customer?: CustomerRecord }> {
  const email = normalizeGmail(input.email);
  const list = await readCustomers();
  const found = list.find((c) => c.email === email);
  if (!found || !verifyPassword(input.password, found.passwordHash)) {
    return { ok: false, error: "Invalid Gmail or password." };
  }
  found.lastLoginAt = new Date().toISOString();
  await writeCustomers(list);
  return { ok: true, customer: found };
}
