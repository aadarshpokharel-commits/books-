import { createBrowserClient } from "@supabase/ssr";
import {
  getSupabasePublicKey,
  getSupabaseUrl,
  isSupabaseClientConfigured,
} from "./config";

export function createSupabaseBrowserClient() {
  if (!isSupabaseClientConfigured()) {
    return null;
  }
  return createBrowserClient(getSupabaseUrl()!, getSupabasePublicKey()!);
}
