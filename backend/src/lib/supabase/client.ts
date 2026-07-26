import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Browser-side Supabase client.
 * Safe to import in Client Components.
 * Uses the anon key — RLS policies enforce data access rules.
 */
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
