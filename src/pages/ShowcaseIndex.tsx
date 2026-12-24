import { graduation } from "../lib/galleryLinks";
import { ContactLinks, Email, Reels } from "../Brand";
import { brand, people } from "../lib/identity";
import { Masthead, Opening, NameStory } from "./Identity";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { request } from "../lib/api";
import type { Gallery } from "../lib/types";

export type Page = {
  slug: string;
  title: string;
  body: string;
  showcase: string;
  film: string;
  published: boolean;
};
type Site = {
  readOnly?: boolean;
  frames?: { path: string; slug: string }[];
  quotes?: { testimonial: string }[];
  pages: Page[];
  galleries: Gallery[];
  urls: Record<string, string>;
  slots: { starts: string }[];
};
export const sections = ["home", "about", "mission", "experience"];

function Booking({ slots }: Pick<Site, "slots">) {
  const [day, choose] = useState("");
  const [time, setTime] = useState("");
  const [status, show] = useState("");
  const [busy, setBusy] = useState(false);
  const dates = slots.map((s) => new Date(s.starts));
  const days = [...new Set(dates.map((d) => d.toDateString()))];
  return (
    <form
      className="paper"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        try {
          await request("inquire", {
            ...Object.fromEntries(new FormData(form)),
            starts: time || null,
          });
          show(
            time
              ? "Request received. Your time is pending confirmation."
              : "Thank you. Your inquiry has been received.",
          );
          form.reset();
          setTime("");
          choose("");
        } catch (err) {
          show(String(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="serif">Plan a shoot</h2>
      <p>
        Prefer email? <Email />
      </p>
      <p>
        Send a general inquiry or request an available time in{" "}
        {Intl.DateTimeFormat().resolvedOptions().timeZone}.
      </p>
      {days.length > 0 && (
        <>
          <label>
            Available dates
            <input
              type="date"
              min={dates[0].toLocaleDateString("sv-SE")}
              max={dates[dates.length - 1].toLocaleDateString("sv-SE")}
              onChange={(e) => {
                choose(
                  e.target.value
                    ? new Date(e.target.value + "T12:00").toDateString()
                    : "",
                );
                setTime("");
              }}
            />
          </label>
          <div className="choices">
            {days.map((d) => (
              <button
                type="button"
                key={d}
                aria-pressed={d === day}
                onClick={() => {
                  choose(d);
                  setTime("");
                }}
              >
                {d}
              </button>
            ))}
          </div>
          {day && !days.includes(day) && <p>No slots on this date.</p>}
          <div className="choices">
            {dates
              .filter((d) => d.toDateString() === day)
              .map((d) => (
                <button
                  type="button"
                  key={d.toISOString()}
                  aria-pressed={time === d.toISOString()}
                  onClick={() =>
                    setTime(time === d.toISOString() ? "" : d.toISOString())
                  }
                >
                  {d.toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                    timeZoneName: "short",
                  })}
                </button>
              ))}
          </div>
        </>
      )}
      <label>
        Name
        <input required name="name" maxLength={150} />
      </label>
      <label>
        Email
        <input required type="email" name="email" maxLength={254} />
      </label>
      <label>
        What would you like to photograph?
        <textarea required name="message" maxLength={3000} />
      </label>
      <button className="btn solid" disabled={busy}>
        {time ? "Request booking" : "Send inquiry"}
      </button>
      <p role="status">{status}</p>
    </form>
  );
}

function StoryPhotos({ slug }: { slug: string }) {
  const [images, set] = useState<string[]>([]);
  const [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    request("preview", { slug })
      .then(({ photos, urls }) => {
        if (active)
          set(photos.map((p: { thumb_path: string }) => urls[p.thumb_path]));
      })
      .catch((e) => fail(String(e)));
    return () => {
      active = false;
    };
  }, [slug]);
  if (error) return <p>{error}</p>;
  return (
    <div className="sc-grid">
      {images.map((url, i) => (
        <Link className="sc-shot" key={i} to={"/p/" + slug}>
          <img
            loading="lazy"
            alt={"Open photograph collection, image " + (i + 1)}
            src={url}
          />
        </Link>
      ))}
    </div>
  );
}
function PrintView({ children }: { children: React.ReactNode }) {
  const [look, setLook] = useState(0);
  return (
    <div className={"print-view print-" + look}>
      <div role="group" aria-label="View photographs in a different tone">
        {["Original", "Sun faded", "Silver"].map((label, index) => (
          <button
            key={label}
            aria-pressed={look === index}
            onClick={() => setLook(index)}
          >
            {label}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}
export default function ShowcaseIndex() {
  const { slug = "home" } = useParams();
  const { pathname } = useLocation();
  const [site, set] = useState<Site>();
  const [error, fail] = useState("");
  useEffect(() => {
    request("site")
      .then(set)
      .catch((e) => fail(String(e)));
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  if (!site)
    return (
      <div className="app journal">
        <Masthead />
        <main className="paper">
          {error ? (
            <>
              <h1>Our journal is temporarily unavailable.</h1>

              <Link to="/client">Client portal</Link>
              <Link to="/studio">Photographer Studio</Link>
            </>
          ) : (
            "Loading…"
          )}
        </main>
      </div>
    );
  const { galleries, urls } = site;
  const pages = site.pages
    .map(brand)
    .map((p) =>
      p.slug === "himanee" &&
      !p.showcase &&
      galleries.some((g) => g.public_slug === graduation)
        ? { ...p, showcase: graduation }
        : p,
    );
  const home = pathname === "/";
  const portfolio = pathname === "/showcase";
  const about = pages.find((p) => p.slug === "about");
  const bios = people.flatMap((slug) =>
    pages.filter((p) => p.slug === slug && p.body.trim()),
  );
  const page = pages.find((p) => p.slug === slug);
  const stories = pages.filter(
    (p) => !sections.includes(p.slug) && !people.includes(p.slug),
  );
  const gallery = (p: Page) =>
    galleries.find((g) => g.public_slug === p.showcase);
  const selected = site.frames || [];
  const cover = (p: Page) =>
    urls[
      gallery(p)?.cover_path ||
        selected.find((f) => f.slug === p.showcase)?.path ||
        ""
    ];
  const collection = selected
    .map((f) => ({
      image: urls[f.path],
      url: "/p/" + f.slug,
      title: galleries.find((g) => g.public_slug === f.slug)?.title,
    }))
    .filter((f) => f.image && f.title);
  const frames = [
    ...new Set(
      [
        page && cover(page),
        ...stories.map(cover),
        ...collection.map((f) => f.image),
        ...galleries.map((g) => urls[g.cover_path || ""]),
      ].filter((url): url is string => !!url),
    ),
  ].slice(0, 6);
  const more = galleries.filter(
    (g) => !pages.some((p) => g.public_slug === p.showcase),
  );
  const hero = page && cover(page);
  return (
    <div className="app journal">
      <Masthead />
      <main key={pathname} className="flow">
        {pathname === "/book" ? (
          site.readOnly ? (
            <article className="paper">
              <h1>Tell us your story</h1>
              <p>Bookings in this preview are by email.</p>
              <Email />
            </article>
          ) : (
            <Booking slots={site.slots} />
          )
        ) : (
          <>
            {portfolio ? (
              <h1 className="folio">Stories</h1>
            ) : page ? (
              <>
                {home ? (
                  <Opening
                    images={frames}
                    collection={collection}
                    title={page.title}
                    body={page.body}
                  />
                ) : (
                  <section className={"frame " + (hero ? "exposed" : "")}>
                    {hero && <img src={hero} alt="" />}
                    <div>
                      <small>Hueman &nbsp; / &nbsp; Hetu &amp; Uravi</small>
                      <h1 className="serif">{page.title}</h1>
                    </div>
                  </section>
                )}
                <article className="paper">
                  {slug !== "home" && <p>{page.body}</p>}
                  {!page.film && home && <Reels />}
                  {page.film?.startsWith("films/") ? (
                    <video controls playsInline src={urls[page.film]} />
                  ) : (
                    page.film?.startsWith("https://") && (
                      <a href={page.film} target="_blank" rel="noreferrer">
                        Watch the film ↗
                      </a>
                    )
                  )}
                  {gallery(page) && (
                    <Link to={"/p/" + page.showcase}>View photographs →</Link>
                  )}
                </article>
                {slug !== "home" && gallery(page) && (
                  <PrintView>
                    <StoryPhotos key={page.showcase} slug={page.showcase} />
                  </PrintView>
                )}
              </>
            ) : (
              <p className="paper">This story is unavailable.</p>
            )}
            {(home || portfolio) && (
              <>
                <section id="work" className="spreads">
                  {stories.map((p, i) => (
                    <Link key={p.slug} to={"/stories/" + p.slug}>
                      {cover(p) && <img src={cover(p)} alt="" />}
                      <small>STORY / {String(i + 1).padStart(2, "0")}</small>
                      <h2 className="serif">{p.title}</h2>
                      <p>{p.body.slice(0, 135)} →</p>
                    </Link>
                  ))}
                </section>
                {more.length > 0 && (
                  <section className="sc-index">
                    {more.map((g) => (
                      <Link
                        className="sc-card"
                        key={g.public_slug}
                        to={"/p/" + g.public_slug}
                      >
                        {g.cover_path && (
                          <img src={urls[g.cover_path]} alt="" />
                        )}
                        <div className="sc-card-veil" />
                        <div className="sc-card-text">
                          <h3 className="serif">{g.title}</h3>
                        </div>
                      </Link>
                    ))}
                  </section>
                )}
              </>
            )}

            {home && !!site.quotes?.length && (
              <section className="quotes">
                <small>In their own words</small>
                {site.quotes.map((q, i) => (
                  <blockquote key={i}>“{q.testimonial}”</blockquote>
                ))}
              </section>
            )}
            {(home || slug === "about") && about && (
              <>
                <NameStory />
                {home && (
                  <article className="paper">
                    <small>Behind Hueman</small>
                    <h2 className="serif">
                      <Link to="/stories/about">{about.title} ↗</Link>
                    </h2>
                    <p>{about.body}</p>
                  </article>
                )}
                {bios.length > 0 && (
                  <section className="spreads bios">
                    {bios.map((b) => (
                      <Link key={b.slug} to={"/stories/" + b.slug}>
                        {cover(b) && (
                          <img loading="lazy" src={cover(b)} alt="" />
                        )}
                        <h2 className="serif">{b.title} ↗</h2>
                        <p>{b.body}</p>
                      </Link>
                    ))}
                  </section>
                )}
              </>
            )}
            {!portfolio &&
              sections.includes(slug) &&
              pages
                .filter(
                  (p) =>
                    ["mission", "experience"].includes(p.slug) &&
                    p.slug !== slug,
                )
                .map((p) => (
                  <details className="paper chapter" key={p.slug}>
                    <summary>{p.title}</summary>
                    <p>{p.body}</p>
                    <Link to={"/stories/" + p.slug}>Read more ↗</Link>
                  </details>
                ))}
          </>
        )}
      </main>
      <footer className="end">
        <small>Hetu &amp; Uravi</small>
        <Link to="/book">Tell us your story ↗</Link>
        <div>
          <Link to="/showcase">Stories</Link>
          <Link to="/stories/about">About us</Link>
          <Link to="/client">Client portal</Link>
          <Link to="/studio">Photographer Studio</Link>
          <button
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              })
            }
          >
            Top ↑
          </button>
        </div>
        <ContactLinks />
      </footer>
    </div>
  );
}
