import { shortlist } from "../lib/contactSheet";
import type { Photo } from "../lib/types";
export function Shortlist({
  photos,
  urls,
  favorites,
  cover = null,
  studio = false,
  clientPreview = false,
  open,
}: {
  photos: Photo[];
  urls: Record<string, string>;
  favorites: string[];
  cover?: string | null;
  studio?: boolean;
  clientPreview?: boolean;
  open: (p: Photo) => void;
}) {
  const picks = shortlist(photos, favorites, cover, studio);
  if (!picks.length) return null;
  return (
    <details name={studio || clientPreview ? undefined : "album"} className="shortlist">
      <summary>
        {studio
          ? "Hueman portfolio picks"
          : clientPreview
            ? "Client post picks"
            : "Ideas for your post"}
      </summary>
      <p>
        {studio
          ? "Based on your cover, stars, client favorites and landscape framing. Review permission before starring a public preview."
          : "Your favorites come first, followed by photos that fit a portrait feed. Tap to view."}
      </p>
      <div>
        {picks.map(({ p, reason }) => (
          <button key={p.id} onClick={() => open(p)}>
            <img
              loading="lazy"
              src={urls[p.thumb_path]}
              alt={p.original_name || "View photo"}
            />
            {reason}
          </button>
        ))}
      </div>
    </details>
  );
}
