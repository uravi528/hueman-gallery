import type { SupabaseClient } from "@supabase/supabase-js";
import type { Gallery, Photo } from "./types";
import { fingerprint } from "./contactSheet.ts";
export async function copyGallery(
  source: SupabaseClient,
  dest: SupabaseClient,
  g: Gallery,
  owner: string,
  report: (s: string) => void,
) {
  const existing = await dest
    .from("galleries")
    .select("id,owner_id,slug,is_public,code_hash,allow_downloads")
    .eq("id", g.id)
    .maybeSingle()
    .throwOnError();
  if (existing.data) {
    const row = existing.data;
    if (
      row.owner_id !== owner ||
      row.slug !== g.slug ||
      row.is_public ||
      !row.code_hash ||
      row.allow_downloads
    )
      throw Error(
        "Only a locked, private copy with downloads off can be resumed.",
      );
  } else {
    const {
      id,
      title,
      slug,
      client_name,
      location,
      shoot_date,
      public_slug,
      intro_heading,
      intro_text,
      default_theme,
      default_size,
    } = g;
    const created = await dest
      .from("galleries")
      .insert({
        id,
        title,
        slug,
        client_name,
        location,
        shoot_date,
        public_slug,
        intro_heading,
        intro_text,
        default_theme,
        default_size,
        owner_id: owner,
        is_public: false,
        allow_downloads: false,
        access_code: crypto.randomUUID(),
      })
      .select("code_hash")
      .single()
      .throwOnError();
    if (!created.data.code_hash)
      throw Error("Destination code protection is unavailable.");
  }
  const read = source.storage.from("photos"),
    write = dest.storage.from("photos");
  async function copy(path: string) {
    if (
      !path.startsWith(g.id + "/") ||
      path.includes("..") ||
      path.includes("%") ||
      path.split("/").length !== 2
    )
      throw Error("Unexpected photo location. Check the source gallery.");
    const original = await read.download(path);
    if (original.error || !original.data?.size)
      throw Error("Source file unavailable. Check the old Storage bucket.");
    const hash = await fingerprint(original.data);
    const upload = await write.upload(path, original.data, {
      upsert: false,
      contentType: original.data.type,
    });
    if (upload.error && !/duplicate|already exists/i.test(upload.error.message))
      throw upload.error;
    const saved = await write.download(path);
    if (saved.error || !saved.data || (await fingerprint(saved.data)) !== hash)
      throw Error("Verification failed. No existing file was overwritten.");
    return original.data.size;
  }
  let n = 0,
    total = 0;
  let cover = false;
  for (;;) {
    const { data, count } = await source
      .from("photos")
      .select("*", { count: "exact" })
      .eq("gallery_id", g.id)
      .order("id")
      .range(n, n + 199)
      .throwOnError();
    if (count == null || (!data.length && n < count))
      throw Error("Could not verify the source count.");
    if (n && count !== total)
      throw Error(
        "The gallery changed during import. Retry when editing is finished.",
      );
    total = count;
    for (const row of data as Photo[]) {
      const {
        id,
        storage_path,
        thumb_path,
        width,
        height,
        original_name,
        is_preview,
        sort_order,
      } = row;
      if (!thumb_path.startsWith(g.id + "/thumb-"))
        throw Error("Unexpected preview path.");
      report(
        "Verifying photograph " +
          (n + 1) +
          " of " +
          total +
          " · Keep this tab open",
      );
      const file_size = await copy(storage_path);
      await copy(thumb_path);
      const found = await dest
        .from("photos")
        .select("storage_path,thumb_path")
        .eq("gallery_id", g.id)
        .eq("id", id)
        .maybeSingle()
        .throwOnError();
      if (!found.data)
        await dest
          .from("photos")
          .insert({
            id,
            gallery_id: g.id,
            storage_path,
            thumb_path,
            width,
            height,
            original_name,
            is_preview,
            sort_order,
            file_size,
          })
          .throwOnError();
      else if (
        found.data.storage_path !== storage_path ||
        found.data.thumb_path !== thumb_path
      )
        throw Error("Photo record conflict. Existing record preserved.");
      if (thumb_path === g.cover_path) cover = true;
      n++;
    }
    if (n >= total) break;
  }
  if (!n) throw Error("No photo records found. Check your old account.");
  if (cover && !existing.data)
    await dest
      .from("galleries")
      .update({ cover_path: g.cover_path })
      .eq("id", g.id)
      .throwOnError();
  return n;
}
