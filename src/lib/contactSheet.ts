import type { Photo } from "./types";

export async function fingerprint(file: Blob) {
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

// Compare originals only when their byte lengths could match. Older records
// without sizes must participate in every comparison.
export function candidates(photos: Photo[]) {
  const sizes = new Set<number>();
  const repeated = new Set<number>();
  for (const p of photos) {
    if (p.file_size == null) return photos.length > 1 ? photos : [];
    if (sizes.has(p.file_size)) repeated.add(p.file_size);
    sizes.add(p.file_size);
  }
  return photos.filter((p) => repeated.has(p.file_size!));
}

export function shortlist(
  photos: Photo[],
  favorites: string[],
  cover: string | null,
  studio: boolean,
) {
  const used = new Set<string>();
  const key = (p: Photo) => p.thumb_path;
  const score = (p: Photo) => {
    const ratio = (p.width || 0) / (p.height || 1);
    const portrait = ratio >= 0.7 && ratio <= 1;
    const wide = ratio > 1.2;
    const liked = favorites.includes(p.id);
    const chosen = studio && p.thumb_path === cover;
    const starred = studio && p.is_preview;
    return {
      p,
      points:
        (chosen ? 10 : 0) +
        (starred ? 5 : 0) +
        (liked ? (studio ? 2 : 8) : 0) +
        (studio && wide ? 3 : !studio && portrait ? 4 : 0),
      reason: [
        chosen ? "Cover" : starred ? "Starred" : "",
        liked ? "Favorite" : "",
        wide
          ? "Landscape"
          : portrait
            ? "Feed crop"
            : ratio > 0 && ratio < 0.7
              ? "Vertical story"
              : "",
      ]
        .filter(Boolean)
        .join(" · "),
    };
  };
  return photos
    .map(score)
    .filter((x) => x.reason)
    .sort((a, b) => b.points - a.points)
    .filter(({ p }) => {
      if (used.has(key(p))) return false;
      used.add(key(p));
      return true;
    })
    .slice(0, 4);
}
