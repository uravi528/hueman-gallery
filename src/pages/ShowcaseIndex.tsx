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
  if (!site) return <main className="boot">{error || "Loading…"}</main>;
  const { pages, galleries, urls } = site;
  const page = pages.find((p) => p.slug === slug);
  const stories = pages.filter((p) => !sections.includes(p.slug));
  const gallery = (p: Page) =>
    galleries.find((g) => g.public_slug === p.showcase);
  const cover = (p: Page) => urls[gallery(p)?.cover_path || ""];
  const hero =
    page &&
    (cover(page) ||
      (slug === "home"
        ? urls[galleries.find((g) => g.cover_path)?.cover_path || ""]
        : null));
  return (
    <div className="app journal">
      <nav>
        <Link className="brand serif" to="/">
          hueman<span className="dot">.</span> <small>MIXOFUS</small>
        </Link>
        <Link to="/showcase">Stories</Link>
        <Link to="/stories/about">About us</Link>
        <Link to="/book">Inquire ↗</Link>
      </nav>
      {pathname === "/book" ? (
        <Booking slots={site.slots} />
      ) : (
        <>
          {page ? (
            <>
              <section className={"frame " + (hero ? "exposed" : "")}>
                {hero && <img src={hero} alt="" />}
                <div>
                  <small>HUEMAN &nbsp; / &nbsp; MIXOFUS</small>
                  <h1 className="serif">{page.title}</h1>
                  {slug === "home" && <p>{page.body}</p>}
                </div>
              </section>
              <article className="paper">
                {slug !== "home" && <p>{page.body}</p>}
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
                <StoryPhotos key={page.showcase} slug={page.showcase} />
              )}
            </>
          ) : (
            <p className="paper">This story is unavailable.</p>
          )}
          {slug === "home" && (
            <>
              <section className="spreads">
                {stories.map((p, i) => (
                  <Link key={p.slug} to={"/stories/" + p.slug}>
                    {cover(p) && <img src={cover(p)} alt="" />}
                    <small>STORY / {String(i + 1).padStart(2, "0")}</small>
                    <h2 className="serif">{p.title}</h2>
                    <p>{p.body.slice(0, 135)} →</p>
                  </Link>
                ))}
              </section>
              {galleries.length > 0 && (
                <main className="sc-index">
                  {galleries.map((g) => (
                    <Link
                      className="sc-card"
                      key={g.public_slug}
                      to={"/p/" + g.public_slug}
                    >
                      {g.cover_path && <img src={urls[g.cover_path]} alt="" />}
                      <div className="sc-card-veil" />
                      <div className="sc-card-text">
                        <h3 className="serif">{g.title}</h3>
                      </div>
                    </Link>
                  ))}
                </main>
              )}
            </>
          )}
          {(slug === "home" || sections.includes(slug)) &&
            pages
              .filter(
                (p) => sections.slice(1).includes(p.slug) && p.slug !== slug,
              )
              .map((p) => (
                <article key={p.slug} className="paper">
                  <h2 className="serif">
                    <Link to={"/stories/" + p.slug}>{p.title} ↗</Link>
                  </h2>
                  <p>{p.body}</p>
                </article>
              ))}
        </>
      )}
      <nav>
        <Link to="/book">Plan a shoot ↗</Link>
        <Link to="/studio">Photographer Studio</Link>
      </nav>
    </div>
  );
}
