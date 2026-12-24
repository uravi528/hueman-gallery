import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";

import { readFileSync } from "node:fs";
const graduation = "himanee-graduation-nntigj";
async function selection(db, pages) {
  if (process.env.VERCEL_ENV !== "preview") return null;
  const [cover, ...images] = JSON.parse(readFileSync("selection.json", "utf8"));
  if (!images.length) return null;
  const stories =
    pages ??
    (await result(
      db
        .from("pages")
        .select("slug,showcase")
        .eq("slug", "himanee")
        .eq("published", true),
    ));
  if (
    !stories.some(
      (p) => p.slug === "himanee" && (!p.showcase || p.showcase === graduation),
    )
  )
    return null;
  if (
    await result(
      db
        .from("galleries")
        .select("id")
        .eq("public_slug", graduation)
        .maybeSingle(),
    )
  )
    return null;
  const photos = images.map((_, id) => ({ id, thumb_path: "print-" + id }));
  return {
    g: {
      public_slug: graduation,
      title: "Himanee’s graduation",
      cover_path: "print-" + images.indexOf(cover),
    },
    photos,
    urls: Object.fromEntries(images.map((url, i) => ["print-" + i, url])),
  };
}
async function result(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}
export function validInquiry(b) {
  return (
    [b.name, b.email, b.message].every(
      (x) => typeof x === "string" && x.trim() && x.length <= 3000,
    ) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email) &&
    b.email.length <= 254 &&
    b.name.length <= 150 &&
    (b.starts == null ||
      (typeof b.starts === "string" && Number.isFinite(Date.parse(b.starts))))
  );
}
export async function sign(db, paths) {
  const urls = {};
  const unique = [...new Set(paths.filter(Boolean))];
  for (let i = 0; i < unique.length; i += 100) {
    const rows = await result(
      db.storage
        .from("photos")
        .createSignedUrls(unique.slice(i, i + 100), 1800),
    );
    for (const r of rows) if (r.signedUrl) urls[r.path] = r.signedUrl;
  }
  return urls;
}
const fields =
  "id,title,public_slug,cover_path,intro_heading,intro_text,default_theme,logo_url,watermark_url,watermark_enabled,location,shoot_date";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const fail = (status, error) => res.status(status).json({ error });
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return fail(400, "JSON POST required");
  const b = req.body || {};
  const { action, slug, code = "" } = b;
  const bad = () => fail(400, "Check your details and try again.");
  if (
    !["site", "preview", "portal", "save", "inquire", "feedback"].includes(
      action,
    ) ||
    JSON.stringify(b).length > 80000
  )
    return bad();
  if (
    process.env.VERCEL_ENV === "preview" &&
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    if (action === "site" || action === "preview")
      return res.json({ publicPreview: true });
    return fail(
      503,
      "This preview is read-only. Configure staging access to use this feature.",
    );
  }
  try {
    const db = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } },
    );
    const ip =
      req.headers["x-vercel-forwarded-for"] || req.socket.remoteAddress;
    const limit = (key, cap) =>
      result(
        db.rpc("consume", {
          k_in: createHash("sha256").update(key).digest("hex"),
          cap,
        }),
      );
    const busy = () =>
      fail(429, "Too many requests. Try again in ten minutes.");
    if (!(await limit("all:" + ip, 180))) return busy();
    if (action === "inquire") {
      if (!validInquiry(b)) return bad();
      if (!(await limit("form:" + ip, 6))) return busy();
      const { error } = await db.from("inquiries").insert({
        name: b.name,
        email: b.email,
        message: b.message,
        starts: b.starts ?? null,
      });
      return error
        ? fail(409, "Could not submit. Refresh availability and retry.")
        : res.json({ ok: true });
    }
    if (action === "site") {
      const pages = await result(
        db.from("pages").select("*").eq("published", true).order("slug"),
      );
      const galleries = await result(
        db
          .from("galleries")
          .select("id,title,public_slug,cover_path")
          .eq("is_public", true)
          .order("created_at", { ascending: false }),
      );
      const slots = await result(
        db
          .from("slots")
          .select("starts")
          .eq("available", true)
          .gt("starts", new Date().toISOString())
          .order("starts"),
      );
      const { data: quotes } = await db
        .from("gallery_feedback")
        .select("testimonial")
        .eq("published", true)
        .eq("consent", true)
        .order("created_at", { ascending: false })
        .limit(12);
      const selects = galleries.length
        ? await result(
            db
              .from("photos")
              .select("gallery_id,thumb_path")
              .in(
                "gallery_id",
                galleries.slice(0, 20).map((g) => g.id),
              )
              .eq("is_preview", true)
              .order("sort_order")
              .limit(40),
          )
        : [];
      const frames = selects.slice(0, 12).map((p) => ({
        path: p.thumb_path,
        slug: galleries.find((g) => g.id === p.gallery_id)?.public_slug,
      }));
      const urls = await sign(db, [
        ...frames.map((f) => f.path),
        ...galleries.map((g) => g.cover_path),
        ...pages
          .filter(
            (p) =>
              ["hetu", "urav"].includes(p.slug) &&
              p.portrait?.startsWith("portraits/" + p.slug + "/") &&
              /^portraits\/(hetu|urav)\/[a-f0-9-]{36}[.]jpg$/.test(p.portrait),
          )
          .map((p) => p.portrait),
        ...pages.map((p) => p.film).filter((p) => p?.startsWith("films/")),
      ]);
      const archive =
        !galleries.some((g) => g.public_slug === graduation) &&
        (await selection(db, pages));
      if (archive) {
        galleries.push(archive.g);
        Object.assign(urls, archive.urls);
        frames.push(
          ...archive.photos.map((p) => ({
            slug: graduation,
            path: p.thumb_path,
          })),
        );
      }
      return res.json({
        pages,
        galleries,
        slots,
        urls,
        frames,
        quotes: quotes || [],
      });
    }
    if (
      typeof slug !== "string" ||
      !slug ||
      slug.length > 300 ||
      typeof code !== "string" ||
      code.length > 128
    )
      return bad();
    const preview = action === "preview";
    const query = db.from("galleries");
    const g = await result(
      preview
        ? query
            .select(fields)
            .eq("public_slug", slug)
            .eq("is_public", true)
            .maybeSingle()
        : query
            .select(
              fields +
                ",slug,client_name,allow_downloads,default_size,progress,plan,client_notes,favorites",
            )
            .eq("slug", slug)
            .maybeSingle(),
    );
    if (!g && preview && slug === graduation) {
      const archive = await selection(db);
      if (archive) return res.json(archive);
    }
    if (!g) return fail(404, "Gallery unavailable");
    if (!preview) {
      if (code && !(await limit("gate:" + g.id, 30))) return busy();
      const allowed = await result(
        db.rpc("verify_gallery", { gid: g.id, candidate: code }),
      );
      if (!allowed) {
        if (code)
          await result(
            db
              .from("audit_events")
              .insert({ event: "Access denied", subject: g.id }),
          );
        return res.json({ locked: true });
      }
    }
    if (action === "feedback") {
      const { feedback, testimonial, consent } = b;
      if (
        typeof feedback !== "string" ||
        typeof testimonial !== "string" ||
        feedback.length > 3000 ||
        testimonial.length > 800 ||
        consent !== !!testimonial.trim() ||
        (!feedback.trim() && !testimonial.trim())
      )
        return bad();
      if (!(await limit("response:" + ip + ":" + g.id, 5))) return busy();
      await result(
        db.from("gallery_feedback").insert({
          gallery_id: g.id,
          feedback: feedback.trim(),
          testimonial: testimonial.trim(),
          consent,
        }),
      );
      return res.json({ ok: true });
    }
    if (action === "portal") {
      const { data: letter } = await db
        .from("galleries")
        .select("thank_you")
        .eq("id", g.id)
        .maybeSingle();
      g.thank_you = letter?.thank_you;
    }
    const photos = [];
    for (;;) {
      let q = db
        .from("photos")
        .select(
          g.allow_downloads
            ? "id,thumb_path,storage_path,width,height"
            : "id,thumb_path",
        )
        .eq("gallery_id", g.id);
      if (preview) q = q.eq("is_preview", true);
      const rows = await result(
        q
          .order("sort_order")
          .order("id")
          .range(photos.length, photos.length + 499),
      );
      photos.push(...rows);
      if (rows.length < 500) break;
    }
    if (action === "save") {
      const ids = new Set(photos.map((p) => p.id));
      if (
        !Array.isArray(b.favorites) ||
        !b.favorites.every((id) => ids.has(id)) ||
        typeof b.notes !== "string" ||
        b.notes.length > 5000
      )
        return bad();
      await result(
        db
          .from("galleries")
          .update({
            favorites: [...new Set(b.favorites)],
            client_notes: b.notes,
          })
          .eq("id", g.id),
      );
      return res.json({ ok: true });
    }
    if (!preview)
      await result(
        db.from("audit_events").insert({
          event: g.allow_downloads
            ? "Gallery and originals issued"
            : "Gallery viewed",
          subject: g.id,
        }),
      );
    const urls = await sign(db, [
      g.cover_path,
      ...photos.flatMap((p) => [p.thumb_path, p.storage_path]),
    ]);
    return res.json({ g, photos, urls });
  } catch {
    return fail(503, "Service unavailable. Please try again later.");
  }
}
