import { graduation } from "../lib/galleryLinks";
import { ContactLinks, Email, Reels } from "../Brand";
import { brand, people } from "../lib/identity";
import { Masthead, Opening, NameStory } from "./Identity";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { request } from "../lib/api";
import type { Gallery } from "../lib/types";

export type Page = {
  teaser?: string | null;
  portrait?: string | null;
  hue?: string | null;
  invitation?: string | null;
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
export const sections = ["home", "about", "mission", "experience", "pricing"];

function Booking({ slots, readOnly }: Pick<Site, "slots" | "readOnly">) {
  const [day, choose] = useState("");
  const [time, setTime] = useState("");
  const [status, show] = useState("");
  const [busy, setBusy] = useState(false);
  const dates = slots.map((s) => new Date(s.starts));
  const days = [...new Set(dates.map((d) => d.toDateString()))];
  return (
    <form
      className="paper inquiry"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        try {
          const fields = new FormData(form);
          const name = String(fields.get("name")),
            email = String(fields.get("email"));
          const message = [
            fields.get("message"),
            ...[
              "Phone",
              "Contact preference",
              "Photography",
              "Format",
              "Location",
              "Date",
              "Time",
              "Vision",
              "Referral",
            ].map((key) =>
              fields.get(key) ? key + " · " + fields.get(key) : "",
            ),
          ]
            .filter(Boolean)
            .join("\n");
          if (readOnly) {
            window.location.href =
              "mailto:huemanstory2181@gmail.com?subject=Hueman%20inquiry&body=" +
              encodeURIComponent([name, email, message].join("\n"));
            show("Send the draft in your email app to complete your inquiry.");
            return;
          }
          await request("inquire", {
            name,
            email,
            message,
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
      <small>INQUIRIES &amp; BOOKINGS</small>
      <h1>What brings you here?</h1>
      <p>
        Tell us a little about yourself and the people you’d love in the frame.
        If you’re still working out dates, leave them open.
      </p>
      <p>
        Prefer email? <Email />
      </p>
      <fieldset>
        <legend>01 &nbsp; Getting in touch</legend>
        <label>
          Your name
          <input autoComplete="name" required name="name" maxLength={150} />
        </label>
        <label>
          Email
          <input
            autoComplete="email"
            required
            type="email"
            name="email"
            maxLength={254}
          />
        </label>
        <label>
          Phone number
          <input autoComplete="tel" type="tel" name="Phone" maxLength={32} />
        </label>
        <label>
          How should we reach you?
          <select name="Contact preference">
            <option>Email</option>
            <option>Text</option>
            <option>Call</option>
          </select>
        </label>
        <label className="wide">
          How did you hear about Hueman?
          <input
            name="Referral"
            maxLength={100}
            placeholder="A friend, Instagram, an event…"
          />
        </label>
      </fieldset>
      <fieldset>
        <legend>02 &nbsp; Your story</legend>
        <label>
          What are we photographing?
          <select name="Photography">
            <option value="">Still deciding</option>
            <option>Graduation</option>
            <option>Brand story</option>
            <option>Portraits</option>
            <option>Couple or family</option>
            <option>Wedding or event</option>
            <option>Something else</option>
          </select>
        </label>
        <label>
          What would you like to take home?
          <select name="Format">
            <option>Photographs</option>
            <option>Interview film</option>
            <option>Both</option>
            <option>Still deciding</option>
          </select>
        </label>
        <label className="wide">
          Who’s involved, and why does this moment matter to you?
          <textarea required name="message" maxLength={1200} />
        </label>
        <label className="wide">
          What’s your vision?
          <textarea
            name="Vision"
            maxLength={850}
            placeholder="A feeling, a colour, a shot you’d love, or a link to a mood board…"
          />
        </label>
      </fieldset>
      <fieldset>
        <legend>03 &nbsp; A place and a time</legend>
        <label className="wide">
          Where do you picture this happening?
          <input name="Location" maxLength={150} />
        </label>
        {!time && (
          <>
            <label>
              Preferred date
              <input
                name="Date"
                type="date"
                min={new Date(
                  Date.now() - new Date().getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 10)}
              />
            </label>
            <label>
              Ideal time or flexibility
              <input
                name="Time"
                maxLength={100}
                placeholder="Around 5 pm, weekends…"
              />
            </label>
          </>
        )}
      </fieldset>
      {!!slots.length && (
        <p>
          Or request an opening in{" "}
          {Intl.DateTimeFormat().resolvedOptions().timeZone}. Selecting a slot
          replaces your preferred date and time.
        </p>
      )}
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
      <button className="btn solid" disabled={busy}>
        {readOnly
          ? "Open email draft"
          : time
            ? "Request booking"
            : "Send inquiry"}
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
  const { pathname } = useLocation();
  const { slug = pathname === "/pricing" ? "pricing" : "home" } = useParams();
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
  const intro = pages.find((p) => p.slug === "home");
  const about = pages.find((p) => p.slug === "about");
  const experience = pages.find((p) => p.slug === "experience");
  const bios = people.flatMap((slug) =>
    pages.filter((p) => p.slug === slug && p.body.trim()),
  );
  const page =
    pages.find((p) => p.slug === slug) ??
    (slug === "pricing"
      ? {
          slug,
          title: "Pricing",
          body: "For a personal quote, tell us where you’ll be, who’s coming and whether you’d like photographs, an interview film or both.",
          film: "",
          showcase: "",
          published: true,
        }
      : undefined);
  const stories = pages.filter(
    (p) => !sections.includes(p.slug) && !people.includes(p.slug),
  );
  const gallery = (p: Page) =>
    galleries.find((g) => g.public_slug === p.showcase);
  const selected = site.frames || [];
  const cover = (p: Page) =>
    (p.portrait && urls[p.portrait]) ||
    urls[
      gallery(p)?.cover_path ||
        selected.find((f) => f.slug === p.showcase)?.path ||
        ""
    ];
  const storyImage = (story: Page) =>
    selected.find(
      (f) =>
        f.slug === story.showcase &&
        urls[f.path] &&
        urls[f.path] !== cover(story),
    )?.path;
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
          <Booking slots={site.slots} readOnly={site.readOnly} />
        ) : (
          <>
            {portfolio ? (
              <header className="stories-intro">
                <h1 className="folio">Stories</h1>
                <p>
                  Meet the people in our photographs and hear what the day meant
                  to them.
                </p>
              </header>
            ) : page ? (
              <>
                {home ? (
                  <Opening
                    images={frames}
                    title={page.title}
                    body={page.body}
                  />
                ) : (
                  <section
                    className={
                      "frame " +
                      (hero ? "exposed " : "") +
                      (people.includes(slug)
                        ? "portrait-page"
                        : slug === "parampara"
                          ? "parampara"
                          : slug === "about"
                            ? "our-page"
                            : "")
                    }
                  >
                    {hero && <img src={hero} alt="" />}
                    <div>
                      <small>
                        {people.includes(slug)
                          ? "Behind the camera"
                          : slug === "about"
                            ? "Hetu & Uravi · Two photographers"
                            : "Hueman   /   Hetu & Uravi"}
                      </small>
                      <h1 className="serif">{page.title}</h1>
                    </div>
                  </section>
                )}
                <article
                  className={home && !page.film ? "work-heading" : "paper"}
                >
                  {home && !page.film && (
                    <Link to="/showcase">Selected stories</Link>
                  )}
                  {slug === "pricing" && (
                    <Link className="quote-link" to="/book">
                      Request a quote ↗
                    </Link>
                  )}
                  {slug !== "home" && <p>{page.body}</p>}
                  {!page.film && home && <Reels />}
                  {page.film?.startsWith("films/") ? (
                    <video controls playsInline src={urls[page.film]} />
                  ) : (
                    page.film?.startsWith("https://") && (
                      <a href={page.film} target="_blank" rel="noreferrer">
                        Watch the film
                      </a>
                    )
                  )}
                  {gallery(page) && (
                    <Link to={"/p/" + page.showcase}>View photographs</Link>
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
                  {(home ? stories.slice(0, 3) : stories).map((p, i) => (
                    <Link
                      className={p.slug === "parampara" ? "parampara" : ""}
                      key={p.slug}
                      to={"/stories/" + p.slug}
                    >
                      {cover(p) && (
                        <img
                          loading="lazy"
                          src={urls[storyImage(p) || ""] || cover(p)}
                          alt=""
                        />
                      )}
                      <small>STORY / {String(i + 1).padStart(2, "0")}</small>
                      <h2 className="serif">{p.title}</h2>
                      {p.teaser && <p className="story-caption">{p.teaser}</p>}
                      <span className="story-label">Read the story</span>
                    </Link>
                  ))}
                </section>
                {home && (more.length > 0 || stories.length > 3) && (
                  <Link className="all-work" to="/showcase">
                    Browse all stories
                  </Link>
                )}
                {portfolio && more.length > 0 && (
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

            {home && <NameStory images={frames.slice(-3)} hue={intro?.hue} />}
            {home && about && (
              <section className="about-link">
                <small>Hetu &amp; Uravi</small>
                <Link to="/stories/about">{about.title}</Link>
                <p>
                  {about.teaser ||
                    "We started by photographing friends. Then we started asking questions."}
                </p>
              </section>
            )}
            {slug === "about" && about && (
              <>
                {bios.length > 0 && (
                  <section className="bios spreads">
                    {bios.map((b, i) => (
                      <Link key={b.slug} to={"/stories/" + b.slug}>
                        {cover(b) ? (
                          <img loading="lazy" src={cover(b)} alt={b.title} />
                        ) : (
                          <span className="initial">{b.title[0]}</span>
                        )}
                        <small>PHOTOGRAPHER / 0{i + 1}</small>
                        <h2 className="serif">{b.title}</h2>
                        {b.teaser && <p>{b.teaser}</p>}
                        <span className="story-label">Meet {b.title}</span>
                      </Link>
                    ))}
                  </section>
                )}

                {experience && (
                  <article className="paper experience">
                    <h2>{experience.title}</h2>
                    <p>{experience.body}</p>
                    {experience.film?.startsWith("films/") && (
                      <video controls playsInline src={urls[experience.film]} />
                    )}
                    {experience.film?.startsWith("https://") && (
                      <a
                        href={experience.film}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Watch the film
                      </a>
                    )}
                    {gallery(experience) && (
                      <Link to={"/p/" + experience.showcase}>
                        View photographs
                      </Link>
                    )}
                  </article>
                )}
                <section className="further">
                  {pages
                    .filter((p) => p.slug === "mission")
                    .map((p) => (
                      <Link key={p.slug} to={"/stories/" + p.slug}>
                        {p.title}
                      </Link>
                    ))}
                </section>
              </>
            )}
            {people.includes(slug) && (
              <Link className="all-work" to="/stories/about">
                Meet the photographers
              </Link>
            )}
            {slug === "about" &&
              about &&
              experience &&
              !!site.quotes?.length && (
                <section className="quotes">
                  <small>In their own words</small>
                  {site.quotes.map((q, i) => (
                    <blockquote key={i}>“{q.testimonial}”</blockquote>
                  ))}
                </section>
              )}
          </>
        )}
      </main>
      <footer className="end">
        <small>Hetu &amp; Uravi</small>
        <Link to="/book">
          {intro?.invitation || "Would you like to tell your story?"}
        </Link>
        <div>
          <Link to="/showcase">Stories</Link>
          <Link to="/stories/about">About us</Link>
          <Link to="/pricing">Pricing</Link>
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
            Top
          </button>
        </div>
        <ContactLinks />
      </footer>
    </div>
  );
}
