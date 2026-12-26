import repair from "../../supabase/repair-feedback.sql?raw";
import { useDesk, Personal, today } from "./Desk";
import { processImage } from "../lib/image";
import { Calendar } from "./Calendar";
import ImportGallery from "./ImportGallery";
import { Wordmark } from "../Brand";
import { editablePages, people } from "../lib/identity";
import { useEffect, useState, useRef } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase as db } from "../lib/supabase";
import Dashboard from "./Dashboard";
import { sections, type Page } from "./ShowcaseIndex";
import { Link } from "react-router-dom";

function Editor({ page, reload }: { page?: Page; reload: () => void }) {
  const [portrait, setPortrait] = useState(page?.portrait || "");
  const [preview, display] = useState("");
  useEffect(() => {
    let active = true;
    if (portrait)
      db.storage
        .from("photos")
        .createSignedUrl(portrait, 1800)
        .then(({ data }) => {
          if (active) display(data?.signedUrl || "");
        });
    else display("");
    return () => {
      active = false;
    };
  }, [portrait]);
  const [body, setBody] = useState(page?.body || "");
  const [film, setFilm] = useState(page?.film || "");
  const [busy, setBusy] = useState(false);
  const [message, show] = useState("");
  return (
    <form
      className="paper"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const values = Object.fromEntries(new FormData(form));
        if (film && !film.startsWith("https://") && !film.startsWith("films/"))
          return show("Use an HTTPS film link");
        const row = {
          ...values,
          published: !!values.published,
          film,
          ...(page && people.includes(page.slug)
            ? { portrait: portrait || null }
            : {}),
        };
        for (const field of ["teaser", "hue", "invitation"] as const)
          if (values[field] === "" && !(page && field in page))
            delete (row as Record<string, unknown>)[field];
        setBusy(true);
        const { error } = await (page
          ? people.includes(page.slug) || page.slug === "pricing"
            ? db.from("pages").upsert({ ...row, slug: page.slug })
            : db.from("pages").update(row).eq("slug", page.slug)
          : db.from("pages").insert(row));
        setBusy(false);
        if (error) return show(error.message);
        if (!page) {
          form.reset();
          setBody("");
          setFilm("");
        }
        show("Saved");
        reload();
      }}
    >
      {!page && (
        <label>
          Story URL name
          <input name="slug" required pattern="[a-z0-9-]+" />
        </label>
      )}
      <label>
        Title
        <input required name="title" defaultValue={page?.title} />
      </label>
      <label>
        {page?.slug === "about"
          ? "Who we are · shared introduction"
          : people.includes(page?.slug || "")
            ? "Your personal bio"
            : page?.slug === "pricing"
              ? "Packages, rates and inclusions · visible to everyone when published"
              : "Copy"}
        <textarea
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required={
            page?.slug === "pricing" || people.includes(page?.slug || "")
          }
        />
        {page && ["about", ...people].includes(page.slug) && (
          <>
            <small>Live text preview</small>
            <p className="bio-preview">{body}</p>
          </>
        )}
      </label>
      {page?.slug === "home" ? (
        <>
          <label>
            Inside our name · Hue
            <textarea
              name="hue"
              maxLength={300}
              defaultValue={
                page.hue ??
                "Hue is the colour that takes you back to the story behind each photograph."
              }
            />
          </label>
          <label>
            Inquiry invitation
            <input
              name="invitation"
              maxLength={100}
              defaultValue={
                page.invitation ?? "Would you like to tell your story?"
              }
            />
          </label>
        </>
      ) : page?.slug === "pricing" ? null : (
        <label>
          One-line introduction for the preview card
          <input
            name="teaser"
            maxLength={300}
            defaultValue={
              page?.teaser ??
              (page?.slug === "about"
                ? "We started by photographing friends. Then we started asking questions."
                : "")
            }
          />
        </label>
      )}
      {page && people.includes(page.slug) && (
        <>
          {preview && (
            <img className="desk-portrait" src={preview} alt="Your portrait" />
          )}
          <label>
            Portrait photo
            <input
              type="file"
              accept="image/jpeg,image/webp,image/png"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setBusy(true);
                show("Preparing portrait…");
                try {
                  const { thumbBlob } = await processImage(file, 1800, 0.91);
                  const path =
                    "portraits/" +
                    page.slug +
                    "/" +
                    crypto.randomUUID() +
                    ".jpg";
                  const { error } = await db.storage
                    .from("photos")
                    .upload(path, thumbBlob, { contentType: "image/jpeg" });
                  if (error) throw error;
                  setPortrait(path);
                  show("Portrait ready. Save your bio to attach it.");
                } catch {
                  show(
                    "Portrait upload failed. Check your workspace and try a JPEG.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {portrait && (
            <button
              className="btn"
              type="button"
              onClick={() => setPortrait("")}
            >
              Detach portrait
            </button>
          )}
        </>
      )}
      {page?.slug !== "pricing" && (
        <>
          <label>
            Public gallery slug (after /p/)
            <input
              list="published-galleries"
              name="showcase"
              defaultValue={page?.showcase}
            />
          </label>
          <label>
            Film URL (including Instagram Reels) or uploaded file
            <input value={film} onChange={(e) => setFilm(e.target.value)} />
          </label>
          <label>
            Upload MP4 or WebM
            <input
              type="file"
              accept="video/mp4,video/webm"
              disabled={busy}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const path =
                  "films/" +
                  crypto.randomUUID() +
                  (f.type === "video/webm" ? ".webm" : ".mp4");
                setBusy(true);
                show("Uploading…");
                const { error } = await db.storage
                  .from("photos")
                  .upload(path, f);
                if (!error) setFilm(path);
                setBusy(false);
                show(error?.message || "Uploaded. Save to attach.");
              }}
            />
          </label>
        </>
      )}
      <label>
        <input
          type="checkbox"
          name="published"
          defaultChecked={page?.published}
        />{" "}
        Published
      </label>
      <button disabled={busy} className="btn solid">
        Save
      </button>{" "}
      <span role="status">{message}</span>
    </form>
  );
}
type Entry = {
  title: string;
  location: string;
  shoot_date: string;
  progress: string;
  client_name: string;
  plan: string;
  feedback: string;
  testimonial: string;
  published: boolean;
  consent: boolean;
  galleries: { title: string };
  created_at: string;
  id: string;
  name: string;
  email: string;
  message: string;
  status: string;
  starts: string;
  available: boolean;
  at: string;
  event: string;
  subject: string;
  actor: string;
};
export default function Studio({ session }: { session: Session }) {
  const desk = useDesk();
  const due = desk.tasks.filter((t) => !t.done && t.due <= today()).length;
  const name =
    desk.seat === "hetu" ? "Hetu" : desk.seat === "urav" ? "Uravi" : "";
  const project = import.meta.env.VITE_SUPABASE_URL?.match(
    /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/,
  )?.[1];
  const tabs = [
    "Galleries",
    "Website",
    "Calendar",
    "Inquiries",
    "Import galleries",
    "Feedback",
    "Clients",
    "Shoot planning",
    "Editing queue",
    name ? name + "’s workspace" : "My workspace",
    "Stories & films",
    "Overview",
    "Settings",
    "Pricing",
    "About us",
  ];
  const [menu, toggle] = useState(false);
  const [tab, choose] = useState(0);
  const [options, setOptions] = useState<
    { public_slug: string; title: string }[]
  >([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [rows, setRows] = useState<Entry[]>([]);
  const [message, show] = useState("");
  const current = useRef(tab);
  current.current = tab;
  async function load() {
    if (current.current !== tab) return;
    show("");
    if (!tab || [2, 4, 12].includes(tab) || (tab === 9 && !desk.seat)) return;
    if ([6, 7, 8, 11].includes(tab)) {
      const { data, error } = await db
        .from("galleries")
        .select("id,title,location,shoot_date,progress,client_name,plan")
        .order("shoot_date", { ascending: tab === 7, nullsFirst: false });
      if (current.current !== tab) return;
      if (error) return show(error.message);
      setRows(data as Entry[]);
      return;
    }
    if ([1, 9, 10, 13, 14].includes(tab)) {
      const { data } = await db
        .from("galleries")
        .select("public_slug,title")
        .eq("is_public", true);
      setOptions((data || []).filter((g) => g.public_slug));
    }
    const { data, error } = await db
      .from(
        [9, 10, 13, 14].includes(tab)
          ? "pages"
          : ["", "pages", "slots", "inquiries", "", "gallery_feedback"][tab],
      )
      .select(tab === 5 ? "*,galleries(title)" : "*")
      .order(
        [9, 10, 13, 14].includes(tab)
          ? "slug"
          : ["", "slug", "starts", "created_at", "at", "created_at"][tab],
        {
          ascending: tab < 3,
        },
      );
    if (current.current !== tab) return;
    if (error) return show(error.message);
    if ([1, 9, 10, 13, 14].includes(tab)) {
      const items = editablePages(data as unknown as Page[]);
      if (!items.some((p) => p.slug === "pricing"))
        items.push({
          slug: "pricing",
          title: "Pricing",
          body: "",
          showcase: "",
          film: "",
          published: false,
        });
      setPages(items);
    } else setRows(data as unknown as Entry[]);
  }
  useEffect(() => {
    void load();
  }, [tab, desk.seat]);
  function done({ error }: { error: { message: string } | null }) {
    if (error) show(error.message);
    else void load();
  }
  return (
    <div className="app workspace">
      <aside className={menu ? "expanded" : ""}>
        <button
          className="menu-trigger"
          aria-expanded={menu}
          onClick={() => toggle(!menu)}
        >
          {menu ? "Close" : "Menu"}
        </button>
        <Link className="serif" to="/">
          <Wordmark />
        </Link>
        {[9, 0, 4, 6, 2, 3, 7, 8, 5, 1, 10, 13, 14, 12].map((i) => (
          <button
            key={i}
            aria-pressed={tab === i}
            onClick={() => {
              toggle(false);
              if (tab === i) return;
              setRows([]);
              setPages([]);
              choose(i);
            }}
          >
            {tabs[i]}
            {i === 9 && due > 0 && (
              <span className="due-count"> · {due} due</span>
            )}
            {i === 3 && desk.pending > 0 && <span> · {desk.pending}</span>}
          </button>
        ))}
        <button onClick={() => db.auth.signOut()}>Sign out</button>
      </aside>
      <main>
        {!tab ? (
          <Dashboard session={session} />
        ) : (
          <div className="page">
            <h1 className="serif">{tabs[tab]}</h1>
            {tab === 5 &&
            /gallery_feedback.*(schema cache|does not exist)/i.test(message) ? (
              <section className="paper">
                <h2>Finish setting up feedback</h2>
                <p>
                  Copy the complete script, run it once in this Studio’s SQL
                  Editor, then refresh this page.
                </p>
                <button
                  className="btn solid"
                  onClick={async (e) => {
                    const button = e.currentTarget;
                    try {
                      await navigator.clipboard.writeText(repair);
                      button.textContent = "Copied ✓";
                    } catch {
                      button.textContent = "Select the script below";
                    }
                  }}
                >
                  Copy setup SQL
                </button>{" "}
                {project && (
                  <a
                    href={
                      "https://supabase.com/dashboard/project/" +
                      project +
                      "/sql/new"
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open SQL Editor ↗
                  </a>
                )}
                <details>
                  <summary>Review script</summary>
                  <textarea readOnly value={repair} />
                </details>
              </section>
            ) : (
              <p role="status">{message}</p>
            )}
            {tab === 5 && !rows.length && !message && (
              <p>
                Client notes and testimonials will appear here. Only consented
                quotes can be published.
              </p>
            )}
            {[1, 10, 13, 14].includes(tab) && (
              <>
                <datalist id="published-galleries">
                  {options.map((g) => (
                    <option key={g.public_slug} value={g.public_slug}>
                      {g.title}
                    </option>
                  ))}
                </datalist>
                {tab === 14 && (
                  <p>
                    Edit your introduction and The Human Experience here. Each
                    photographer can publish a portrait and personal bio from
                    their own workspace.{" "}
                    <button className="btn" onClick={() => choose(9)}>
                      My bio
                    </button>
                  </p>
                )}
                {tab === 13 && (
                  <p>
                    Private client quotes stay in shoot planning.{" "}
                    <Link to="/pricing">View public pricing ↗</Link>
                  </p>
                )}
                {tab === 1 && (
                  <p>
                    The slideshow uses public gallery covers and starred
                    photographs. Review your selection in Galleries before
                    turning on public access.
                  </p>
                )}
                {tab === 10 && (
                  <details>
                    <summary>＋ New story</summary>
                    <Editor reload={load} />
                  </details>
                )}
                {pages
                  .filter((p) =>
                    tab === 13
                      ? p.slug === "pricing"
                      : tab === 14
                        ? ["about", "experience"].includes(p.slug)
                        : tab === 1
                          ? sections.includes(p.slug) &&
                            !["about", "experience", "pricing"].includes(p.slug)
                          : !sections.includes(p.slug) &&
                            !people.includes(p.slug),
                  )
                  .map((p) => (
                    <details key={p.slug} open={tab >= 13 || undefined}>
                      <summary>
                        {p.slug === "about"
                          ? "Who we are"
                          : people.includes(p.slug)
                            ? p.slug === "hetu"
                              ? "Hetu’s bio"
                              : "Uravi’s bio"
                            : p.title}{" "}
                        · {p.published ? "Live" : "Draft"}
                      </summary>
                      <Editor page={p} reload={load} />
                    </details>
                  ))}
              </>
            )}
            {tab === 9 && (
              <Personal
                desk={desk}
                pages={pages}
                go={(i) => {
                  setRows([]);
                  choose(i);
                }}
              >
                {pages
                  .filter((p) => p.slug === desk.seat)
                  .map((p) => (
                    <Editor page={p} key={p.slug} reload={load} />
                  ))}
              </Personal>
            )}
            {tab === 2 && <Calendar desk={desk} />}
            {tab === 4 && <ImportGallery owner={session.user.id} />}
            {tab === 12 && (
              <section className="paper">
                <h2>{session.user.email}</h2>
                <p>Photographer account</p>
                <button
                  className="btn"
                  onClick={() => {
                    setRows([]);
                    choose(0);
                  }}
                >
                  Open Galleries to change password
                </button>
                <Link to="/client">View client entrance</Link>
              </section>
            )}
            {tab === 11 && (
              <section className="paper">
                <h2>{rows.length} galleries</h2>
                <p>
                  {
                    rows.filter(
                      (r) =>
                        r.shoot_date &&
                        new Date(r.shoot_date + "T23:59") >= new Date(),
                    ).length
                  }{" "}
                  upcoming shoots
                </p>
                <button
                  className="btn"
                  onClick={() => {
                    setRows([]);
                    choose(3);
                  }}
                >
                  Review inquiries
                </button>
              </section>
            )}
            {tab >= 6 && tab <= 8 && !rows.length && (
              <p>Create a gallery to get started.</p>
            )}
            {rows.map((r) => (
              <article key={r.id || r.starts} className="paper">
                {tab >= 6 ? (
                  <>
                    <h3>{r.client_name || r.title}</h3>
                    <p>
                      {[r.title, r.shoot_date, r.location]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {tab === 7 && <p>{r.plan}</p>}
                    {tab === 8 ? (
                      <label>
                        Client-visible stage
                        <select
                          value={r.progress}
                          onChange={(e) =>
                            db
                              .from("galleries")
                              .update({ progress: e.target.value })
                              .eq("id", r.id)
                              .then(done)
                          }
                        >
                          {[
                            ...new Set([
                              r.progress,
                              "Planning",
                              "Photographed",
                              "Editing",
                              "Proofing",
                              "Delivered",
                            ]),
                          ].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <p>{r.progress}</p>
                    )}
                    <Link
                      to={
                        "/manage/" +
                        r.id +
                        "#section-" +
                        (tab === 9 ? 1 : tab === 7 ? 2 : 0)
                      }
                    >
                      {tab === 9
                        ? "Edit logo & watermark"
                        : tab === 7
                          ? "Edit shoot plan"
                          : "Open gallery"}{" "}
                    </Link>
                  </>
                ) : (
                  r.starts && new Date(r.starts).toLocaleString()
                )}
                {tab === 3 && (
                  <>
                    <h3>
                      {r.name} · {r.email}
                    </h3>
                    <p style={{ whiteSpace: "pre-wrap" }}>{r.message}</p>
                    <select
                      aria-label="Request status"
                      value={r.status}
                      onChange={(e) =>
                        db
                          .from("inquiries")
                          .update({ status: e.target.value })
                          .eq("id", r.id)
                          .then(done)
                      }
                    >
                      {["Pending", "Confirmed", "Declined", "Closed"].map(
                        (s) => (
                          <option key={s}>{s}</option>
                        ),
                      )}
                    </select>
                  </>
                )}
                {tab === 5 && (
                  <>
                    <h3>
                      {r.galleries?.title} ·{" "}
                      {new Date(r.created_at).toLocaleDateString()}
                    </h3>
                    {r.feedback && (
                      <>
                        <strong>Private feedback</strong>
                        <p>{r.feedback}</p>
                      </>
                    )}
                    {r.consent && r.testimonial && (
                      <>
                        <strong>Approved by client for anonymous use</strong>
                        <blockquote>{r.testimonial}</blockquote>
                        <button
                          className="btn"
                          onClick={() =>
                            db
                              .from("gallery_feedback")
                              .update({ published: !r.published })
                              .eq("id", r.id)
                              .then(done)
                          }
                        >
                          {r.published
                            ? "Remove from homepage"
                            : "Publish testimonial"}
                        </button>
                      </>
                    )}
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
