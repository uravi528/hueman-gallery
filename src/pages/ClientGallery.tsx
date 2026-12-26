import { Letter, Feedback } from "./Letter";
import { archive, filename } from "../lib/originals";
import { SecretField } from "./Access";
import { Wordmark } from "../Brand";
import { request } from "../lib/api";
import { useEffect, useState, useCallback, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { brandUrl } from "../lib/supabase";
import { SavePhoto } from "./SavePhoto";
import { Shortlist } from "./Shortlist";
import type { Gallery, Photo, Theme, GridSize } from "../lib/types";

export default function ClientGallery() {
  const { slug } = useParams();
  const [g, setG] = useState<Gallery | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);

  const [theme, setTheme] = useState<Theme>("light");
  const [size, setSize] = useState<GridSize>("medium");
  const [unlocked, setUnlocked] = useState(false);
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState("");

  const [downloading, waitZip] = useState(false);
  const [saving, save] = useState<{ url: string; name: string } | null>(null);
  const [transfer, display] = useState("");
  const [selectMode, setSelectMode] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [lbIndex, setLbIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);

  const [urls, setUrls] = useState<Record<string, string>>({});
  const photoUrl = (path: string) => urls[path];

  useEffect(() => {
    if (!unlocked) return;
    const timer = window.setInterval(
      () => {
        request("portal", { slug, code })
          .then((data) => {
            if (data.locked) {
              save(null);
              setLbIndex(null);
              setUnlocked(false);
              lock(true);
              setCode("");
              setG(null);
              setCodeErr("Please enter your current code.");
              return;
            }
            setUrls(data.urls);
            setG(data.g);
            setPhotos(data.photos);
          })
          .catch(() => setMessage("Refresh to renew photo access"));
      },
      24 * 60 * 1000,
    );
    return () => clearInterval(timer);
  }, [unlocked, slug, code]);
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [busy, wait] = useState(false);
  const [locked, lock] = useState(false);
  async function openGallery(password: string) {
    try {
      wait(true);
      const data = await request("portal", { slug, code: password });
      if (data.locked) {
        lock(true);
        setCodeErr(password ? "Incorrect code" : "Enter your gallery code");
        return;
      }
      setG(data.g);
      setTheme(data.g.default_theme);
      setSize(data.g.default_size);
      setPicked(
        new Set(
          data.g.favorites.filter((id: string) =>
            data.photos.some((p: Photo) => p.id === id),
          ),
        ),
      );
      setNotes(data.g.client_notes);
      setUrls(data.urls);
      setPhotos(data.photos);
      setUnlocked(true);
    } catch (e) {
      lock(false);
      setCodeErr(String(e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void openGallery("");
  }, [slug]);
  const step = useCallback(
    (n: number) => {
      setLbIndex((i) =>
        i === null ? i : (i + n + photos.length) % photos.length,
      );
    },
    [photos.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lbIndex === null || saving) return;
      if (e.key === "Escape") setLbIndex(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lbIndex, step, saving]);

  if (!g || !unlocked)
    return (
      <main className="app entry">
        <Link className="brand" to="/">
          <Wordmark />
        </Link>
        <section className="entry-panel">
          <div className="entry-title">
            <small>Private client portal</small>
            <h1>{locked ? "Your gallery awaits." : "Your gallery"}</h1>
          </div>
          <form
            className="paper"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) void openGallery(locked ? code : "");
            }}
          >
            <p role="status">{codeErr || "Opening your gallery…"}</p>
            {locked && (
              <>
                <SecretField
                  label="Access code"
                  auto="off"
                  value={code}
                  change={setCode}
                />
                <p>
                  Use the code your photographer shared with you. No account
                  needed.
                </p>
              </>
            )}
            {codeErr && (
              <button className="btn solid" disabled={busy}>
                {busy ? "Checking…" : locked ? "Enter gallery" : "Try again"}
              </button>
            )}
            <div className="entry-links">
              <Link to="/client">Use another gallery link</Link>
              <a href="mailto:huemanstory2181@gmail.com?subject=Gallery%20access">
                Ask Hueman for help
              </a>
            </div>
          </form>
        </section>
      </main>
    );
  const allow = g.allow_downloads;
  const wmOn = g.watermark_enabled && !!g.watermark_url;

  function togglePick(id: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function onShot(i: number, p: Photo) {
    if (selectMode) togglePick(p.id);
    else setLbIndex(i);
  }
  function downloadOne(p: Photo, i: number) {
    if (!allow) return;
    if (!photoUrl(p.storage_path))
      return display("Original unavailable. Reopen your gallery.");
    save({ url: photoUrl(p.storage_path), name: filename(p, i) });
  }
  async function downloadMany() {
    if (!allow) return;
    if (selectMode && !picked.size) return alert("Select photos first");
    const list =
      selectMode && picked.size
        ? photos.filter((p) => picked.has(p.id))
        : photos;
    if (!list.length || downloading) return;
    if (list.length === 1) return downloadOne(list[0], photos.indexOf(list[0]));
    waitZip(true);
    display("Preparing originals…");
    try {
      await archive(list, urls, (n) =>
        display(n + " / " + list.length + " originals"),
      );
      display("Archive ready. Check your selected folder or Downloads.");
    } catch (e) {
      display(
        e instanceof Error && e.name === "AbortError"
          ? "Download cancelled"
          : String(e),
      );
    } finally {
      waitZip(false);
    }
  }
  return (
    <div
      className={`app client-album ${selectMode ? "select-mode" : ""} ${allow ? "" : "no-download"}`}
      data-theme={theme === "dark" ? "dark" : "light"}
    >
      <header>
        <div className="bar">
          {g.logo_url ? (
            <img
              className="brand-logo"
              src={brandUrl(g.logo_url)}
              alt={g.title}
            />
          ) : (
            <div>
              <div className="brand serif">
                <Wordmark />
              </div>
              <div className="brand-sub">Hetu &amp; Uravi</div>
            </div>
          )}
          <div className="top-actions">
            <button
              className="icon-btn"
              title="Switch light / dark"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="4.5" />
                  <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <section className="hero fade">
        <div className="eyebrow">
          {g.client_name
            ? "Welcome, " + g.client_name
            : "Private client gallery"}
        </div>
        <h1 className="serif">{g.title}</h1>
        <div className="meta">
          {g.client_name && (
            <>
              For <b>{g.client_name}</b> &nbsp;·&nbsp;{" "}
            </>
          )}
          {g.location && <>{g.location} &nbsp;·&nbsp; </>}
          <b>{photos.length}</b> images
        </div>
        <div className="divider" />
        <div className="album-notes">
          <Letter gallery={g} />
          <Feedback slug={g.slug} code={code} />
          <details name="album" className="paper client-plan">
            <summary>Plan & favorites ({picked.size})</summary>
            <p>
              {g.shoot_date} {g.location}
            </p>
            <p>{g.plan}</p>
            <textarea
              placeholder="Share ideas with your photographer"
              maxLength={5000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <button className="btn" onClick={() => setSelectMode(!selectMode)}>
              {selectMode ? "Finish picking" : "Pick favorites"}
            </button>
            <button
              className="btn solid"
              onClick={() =>
                request("save", { slug, code, notes, favorites: [...picked] })
                  .then((response) =>
                    setMessage(
                      response.ok
                        ? "Saved for this gallery"
                        : "Your access changed. Reopen the gallery.",
                    ),
                  )
                  .catch((e) => setMessage(String(e)))
              }
            >
              Save notes & favorites
            </button>
            <p role="status">{message}</p>
          </details>
          {allow && (
            <Shortlist
              photos={photos}
              urls={urls}
              favorites={[...picked]}
              open={(p) => setLbIndex(photos.indexOf(p))}
            />
          )}
        </div>
      </section>

      {allow && saving && <SavePhoto {...saving} close={() => save(null)} />}
      <div className="actions">
        <div className="count">
          <b>{photos.length}</b> photographs
          {selectMode && <> &nbsp;·&nbsp; {picked.size} selected</>}
        </div>
        <div className="btn-row">
          <div className="size-ctrl" role="group" aria-label="photo size">
            <button
              className={size === "small" ? "active" : ""}
              title="Small"
              onClick={() => setSize("small")}
            >
              <svg viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
              </svg>
            </button>
            <button
              className={size === "medium" ? "active" : ""}
              title="Medium"
              onClick={() => setSize("medium")}
            >
              <svg viewBox="0 0 24 24">
                <rect x="3" y="3" width="8" height="8" />
                <rect x="13" y="3" width="8" height="8" />
                <rect x="3" y="13" width="8" height="8" />
                <rect x="13" y="13" width="8" height="8" />
              </svg>
            </button>
            <button
              className={size === "large" ? "active" : ""}
              title="Large"
              onClick={() => setSize("large")}
            >
              <svg viewBox="0 0 24 24">
                <rect x="3" y="3" width="18" height="8" />
                <rect x="3" y="13" width="18" height="8" />
              </svg>
            </button>
          </div>

          {allow ? (
            <>
              <button
                className="btn"
                onClick={() => {
                  setSelectMode(!selectMode);
                }}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M9 11l3 3L22 4" />
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
                {selectMode ? "Done" : "Select photos"}
              </button>
              <button
                className="btn solid"
                disabled={downloading || !photos.length}
                onClick={downloadMany}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <path d="M7 10l5 5 5-5" />
                  <path d="M12 15V3" />
                </svg>
                {selectMode
                  ? "Download selected originals"
                  : "Download all originals"}
              </button>
            </>
          ) : (
            <span className="viewing-note">
              <svg viewBox="0 0 24 24">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              Viewing only
            </span>
          )}
        </div>
      </div>

      <p className="transfer" role="status">
        {transfer}
      </p>
      <main className={`gallery ${size}`}>
        {photos.map((p, i) => (
          <div
            key={p.id}
            className={`shot ${picked.has(p.id) ? "picked" : ""}`}
            onClick={() => onShot(i, p)}
          >
            <img src={photoUrl(p.thumb_path)} loading="lazy" alt="" />
            {wmOn && (
              <img className="wm" src={brandUrl(g.watermark_url!)} alt="" />
            )}
            <span className="pick">
              <svg viewBox="0 0 24 24">
                <path d="M5 12l5 5L20 7" />
              </svg>
            </span>
            {allow && (
              <button
                className="dl"
                title="Download original"
                onClick={(e) => {
                  e.stopPropagation();
                  downloadOne(p, i);
                }}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <path d="M7 10l5 5 5-5" />
                  <path d="M12 15V3" />
                </svg>
              </button>
            )}
          </div>
        ))}
        {photos.length === 0 && (
          <div className="empty">No photos in this gallery yet.</div>
        )}
      </main>

      {lbIndex !== null && (
        <div
          className="lb"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLbIndex(null);
          }}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (dx < -45) step(1);
            else if (dx > 45) step(-1);
            touchX.current = null;
          }}
        >
          <button className="close" onClick={() => setLbIndex(null)}>
            <svg viewBox="0 0 24 24">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
          <button className="nav prev" onClick={() => step(-1)}>
            <svg viewBox="0 0 24 24">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <img src={photoUrl(photos[lbIndex].thumb_path)} alt="" />
          <button className="nav next" onClick={() => step(1)}>
            <svg viewBox="0 0 24 24">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
          {allow && (
            <button
              className="lb-dl"
              onClick={() => downloadOne(photos[lbIndex], lbIndex)}
            >
              <svg viewBox="0 0 24 24">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="M7 10l5 5 5-5" />
                <path d="M12 15V3" />
              </svg>
              Save original
            </button>
          )}
        </div>
      )}
    </div>
  );
}
