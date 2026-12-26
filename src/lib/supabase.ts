import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!url || !key) {
  console.warn(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — see .env.example",
  );
}

// Supabase may fall back to the configured Site URL for a preview link.
// Keep the fragment for the SDK and stay on this origin. The Studio route
// still requires an authenticated photographer session.
if (
  window.location.pathname === "/" &&
  new URLSearchParams(window.location.hash.slice(1)).has("access_token")
) {
  window.history.replaceState(
    window.history.state,
    "",
    "/studio" + window.location.hash,
  );
}

// persistSession + autoRefreshToken keep photographers signed in on this device
// across visits, so they only sign in once.
export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function brandUrl(path: string): string {
  return supabase.storage.from("brand").getPublicUrl(path).data.publicUrl;
}
