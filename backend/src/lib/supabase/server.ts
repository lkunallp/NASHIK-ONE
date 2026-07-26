import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Server-side Supabase client.
 * Reads/writes the auth cookie via Next.js `cookies()`.
 * Must only be used in Server Components, Server Actions, and Route Handlers.
 *
 * Call `createClient()` once per request — do NOT cache at module level.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // setAll is called from a Server Component during render.
            // Mutations are silently ignored — middleware will refresh
            // the session on the next request.
          }
        },
      },
    }
  );
}
