/**
 * Lightweight Upstash Redis / Vercel KV REST client (zero external dependencies).
 * Automatically reads Vercel-injected KV_REST_API_* or UPSTASH_REDIS_REST_* env vars.
 */

function getKvConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  } catch {
    return null;
  }
  return { url: url.replace(/\/$/, ""), token };
}

export function isKvConfigured(): boolean {
  return getKvConfig() !== null;
}

async function kvCommand<T = unknown>(args: (string | number)[]): Promise<T> {
  const cfg = getKvConfig();
  if (!cfg) throw new Error("Upstash Redis KV is not configured.");
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Upstash Redis HTTP ${res.status}`);
  }
  const data = (await res.json()) as { result: T; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

export async function kvGetJson<T>(key: string): Promise<T | null> {
  const raw = await kvCommand<string | null>(["GET", key]);
  if (!raw) return null;
  return JSON.parse(raw) as T;
}

export async function kvSetJson<T>(
  key: string,
  value: T,
  ttlSeconds?: number
): Promise<void> {
  const serialized = JSON.stringify(value);
  if (ttlSeconds && ttlSeconds > 0) {
    await kvCommand(["SET", key, serialized, "EX", ttlSeconds]);
  } else {
    await kvCommand(["SET", key, serialized]);
  }
}

export async function kvExists(key: string): Promise<boolean> {
  const result = await kvCommand<number>(["EXISTS", key]);
  return Number(result) > 0;
}

export async function kvPing(): Promise<boolean> {
  try {
    const res = await kvCommand<string>(["PING"]);
    return res === "PONG";
  } catch {
    return false;
  }
}
