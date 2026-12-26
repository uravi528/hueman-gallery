import { createClient } from "@supabase/supabase-js";
import { graduation } from "./galleryLinks";
import { previewPages } from "./identity";

// Before the in-place upgrade, the preview can read the one approved
// public selection. Never use a photographer session or request originals.
const db = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: "hueman-public-preview",
    },
  },
);
export async function publicPreview(action: string) {
  const { data: g, error } = await db
    .from("galleries")
    .select(
      "id,public_slug,title,cover_path,intro_heading,intro_text,watermark_enabled,watermark_url,logo_url",
    )
    .eq("is_public", true)
    .eq("public_slug", graduation)
    .maybeSingle();
  if (error || !g) throw Error("Public collection unavailable");
  const { data: photos, error: failed } = await db
    .from("photos")
    .select("id,thumb_path")
    .eq("gallery_id", g.id)
    .eq("is_preview", true)
    .order("sort_order");
  if (failed) throw Error("Public photographs unavailable");
  const paths = [g.cover_path, ...photos.map((p) => p.thumb_path)].filter(
    (p) => p?.startsWith(g.id + "/thumb-") && !p.includes(".."),
  );
  const urls = Object.fromEntries(
    paths.map((p) => [
      p,
      db.storage.from("photos").getPublicUrl(p).data.publicUrl,
    ]),
  );
  if (action === "preview") return { g, photos, urls };
  return {
    readOnly: true,
    pages: previewPages(),
    galleries: [g],
    frames: photos
      .slice(0, 12)
      .map((p) => ({ path: p.thumb_path, slug: graduation })),
    urls,
    slots: [],
  };
}
