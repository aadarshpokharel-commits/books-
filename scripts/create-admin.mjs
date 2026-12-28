/**
 * AUTHOR'S EDITION — Secure Initial Administrator Provisioning Script
 *
 * Usage (server/local CLI only — NEVER run from browser):
 *   ADMIN_EMAIL=author@yourdomain.com ADMIN_PASSWORD="StrongUniquePassword!" node scripts/create-admin.mjs
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local or shell environment.
 */
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
const fullName = process.env.ADMIN_NAME || "Author Administrator";

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY."
  );
  process.exit(1);
}

if (!email || !email.includes("@")) {
  console.error("Please provide a valid ADMIN_EMAIL.");
  process.exit(1);
}

if (!password || password.length < 12) {
  console.error("Please provide an ADMIN_PASSWORD of at least 12 characters.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  let user = listData.users.find((u) => u.email?.toLowerCase() === email);

  if (!user) {
    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });
    if (createErr) throw createErr;
    user = created.user;
    console.log(`Created Supabase Auth user: ${email} (${user.id})`);
  } else {
    console.log(`Found existing Supabase Auth user: ${email} (${user.id})`);
  }

  const { error: profileErr } = await supabase.from("profiles").upsert({
    id: user.id,
    email,
    full_name: fullName,
    role: "admin",
    updated_at: new Date().toISOString(),
  });
  if (profileErr) throw profileErr;

  console.log(`Provisioned authorized admin role in public.profiles for ${email}.`);
  console.log(
    "Next step: Sign in on manage.CLIENTDOMAIN.com and enroll Two-Factor Authentication (TOTP) under Security & 2FA."
  );
}

main().catch((err) => {
  console.error("Admin provisioning failed:", err.message || err);
  process.exit(1);
});
