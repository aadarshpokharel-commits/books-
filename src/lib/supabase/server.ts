import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  getSupabasePublicKey,
  getSupabaseServerSecretKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from "./config";

export async function createSupabaseServerClient() {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = await cookies();
  return createServerClient(getSupabaseUrl()!, getSupabasePublicKey()!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options?: Record<string, unknown>;
        }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Components may not allow setting cookies
        }
      },
    },
  });
}

export function createSupabaseAdminClient() {
  if (!isSupabaseConfigured()) return null;
  return createClient(getSupabaseUrl()!, getSupabaseServerSecretKey()!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
