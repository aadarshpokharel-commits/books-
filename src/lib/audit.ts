import fs from "fs";
import path from "path";
import crypto from "crypto";
import { isSupabaseConfigured } from "./supabase/config";
import { createSupabaseAdminClient } from "./supabase/server";
import { isKvConfigured, kvGetJson, kvSetJson } from "./kv";

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  resource: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

const KV_AUDIT_KEY = "authors-edition:audit:v1";
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const AUDIT_FILE = IS_SERVERLESS
  ? path.join("/tmp", "authors-edition", "audit-logs.json")
  : path.join(process.cwd(), "data", "audit-logs.json");
const MAX_LOCAL_LOGS = 200;

const globalForAudit = globalThis as typeof globalThis & {
  __aeAuditLogs?: AuditLogEntry[];
};

function readLocalLogs(): AuditLogEntry[] {
  try {
    if (fs.existsSync(AUDIT_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(AUDIT_FILE, "utf8"));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback to memory
  }
  return globalForAudit.__aeAuditLogs ?? [];
}

export async function recordAuditLog(entry: {
  actorId?: string | null;
  actorEmail: string;
  action: string;
  resource?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  const record: AuditLogEntry = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actorEmail: entry.actorEmail,
    action: entry.action,
    resource: entry.resource || "",
    metadata: entry.metadata || {},
    ipAddress: entry.ipAddress,
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      await supabase.from("admin_audit_logs").insert({
        actor_id: entry.actorId || null,
        actor_email: record.actorEmail,
        action: record.action,
        resource: record.resource,
        metadata: record.metadata,
        ip_address: record.ipAddress || null,
      });
      return;
    }
  }

  if (isKvConfigured()) {
    try {
      const existing = (await kvGetJson<AuditLogEntry[]>(KV_AUDIT_KEY)) ?? [];
      const updated = [record, ...existing].slice(0, MAX_LOCAL_LOGS);
      await kvSetJson(KV_AUDIT_KEY, updated);
      return;
    } catch {
      // fall through to local/memory
    }
  }

  const existing = readLocalLogs();
  const updated = [record, ...existing].slice(0, MAX_LOCAL_LOGS);
  globalForAudit.__aeAuditLogs = updated;
  try {
    const dir = path.dirname(AUDIT_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(AUDIT_FILE, JSON.stringify(updated, null, 2), "utf8");
  } catch {
    // Non-blocking audit persistence error
  }
}

export async function getAuditLogs(limit = 50): Promise<AuditLogEntry[]> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (supabase) {
      const { data } = await supabase
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      return (data ?? []).map((row) => ({
        id: row.id,
        actorEmail: row.actor_email,
        action: row.action,
        resource: row.resource ?? "",
        metadata: row.metadata ?? {},
        ipAddress: row.ip_address ?? undefined,
        createdAt: row.created_at,
      }));
    }
  }

  if (isKvConfigured()) {
    try {
      const logs = (await kvGetJson<AuditLogEntry[]>(KV_AUDIT_KEY)) ?? [];
      return logs.slice(0, limit);
    } catch {
      // fall through
    }
  }

  return readLocalLogs().slice(0, limit);
}
