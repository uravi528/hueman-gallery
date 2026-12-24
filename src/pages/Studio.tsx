import { Wordmark } from "../Brand";
import { editablePages, people } from "../lib/identity";
import { useEffect, useState, useRef } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase as db } from "../lib/supabase";
import Dashboard from "./Dashboard";
import { sections, type Page } from "./ShowcaseIndex";
import { Link } from "react-router-dom";

function Editor({ page, reload }: { page?: Page; reload: () => void }) {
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
        const row = { ...values, published: !!values.published, film };
        setBusy(true);
        const { error } = await (page
          ? people.includes(page.slug)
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
            : "Copy"}
        <textarea
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required={people.includes(page?.slug || "")}
        />
        {page && ["about", ...people].includes(page.slug) && (
          <>
            <small>Live text preview</small>
            <p className="bio-preview">{body}</p>
          </>
        )}
      </label>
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
            const { error } = await db.storage.from("photos").upload(path, f);
            if (!error) setFilm(path);
            setBusy(false);
            show(error?.message || "Uploaded. Save to attach.");
          }}
        />
      </label>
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
      {message}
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
  const tabs = [
    "Galleries",
    "Website",
    "Availability",
    "Inquiries",
    "Audit",
    "Feedback",
    "Clients",
    "Shoot planning",
    "Editing queue",
    "Branding",
    "Stories & films",
    "Overview",
    "Settings",
  ];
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
    if (!tab || tab === 12) return;
    if ([6, 7, 8, 9, 11].includes(tab)) {
      const { data, error } = await db
        .from("galleries")
        .select("id,title,location,shoot_date,progress,client_name,plan")
        .order("shoot_date", { ascending: tab === 7, nullsFirst: false });
      if (current.current !== tab) return;
      if (error) return show(error.message);
      setRows(data as Entry[]);
      return;
    }
    if (tab === 1 || tab === 10) {
      const { data } = await db
        .from("galleries")
        .select("public_slug,title")
        .eq("is_public", true);
      setOptions(data || []);
    }
    const { data, error } = await db
      .from(
        tab === 10
          ? "pages"
          : [
              "",
              "pages",
              "slots",
              "inquiries",
              "audit_events",
              "gallery_feedback",
            ][tab],
      )
      .select(tab === 5 ? "*,galleries(title)" : "*")
      .order(
        tab === 10
          ? "slug"
          : ["", "slug", "starts", "created_at", "at", "created_at"][tab],
        {
          ascending: tab < 3,
        },
      );
    if (current.current !== tab) return;
    if (error) return show(error.message);
    if (tab === 1 || tab === 10)
      setPages(editablePages(data as unknown as Page[]));
    else setRows(data as unknown as Entry[]);
  }
  useEffect(() => {
    void load();
  }, [tab]);
  function done({ error }: { error: { message: string } | null }) {
    if (error) show(error.message);
    else void load();
  }
  return (
    <div className="app workspace">
      <aside>
        <Link className="serif" to="/">
          <Wordmark />
        </Link>
        {[11, 6, 0, 2, 3, 7, 8, 1, 10, 5, 9, 4, 12].map((i) => (
          <button
            key={i}
            aria-pressed={tab === i}
            onClick={() => {
              setRows([]);
              choose(i);
            }}
          >
            {tabs[i]}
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
            <p role="status">{message}</p>
            {tab === 5 && !rows.length && !message && (
              <p>
                Client notes and testimonials will appear here. Only consented
                quotes can be published.
              </p>
            )}
            {(tab === 1 || tab === 10) && (
              <>
                <datalist id="published-galleries">
                  {options.map((g) => (
                    <option key={g.public_slug} value={g.public_slug}>
                      {g.title}
                    </option>
                  ))}
                </datalist>
                {tab === 10 && (
                  <details>
                    <summary>＋ New story</summary>
                    <Editor reload={load} />
                  </details>
                )}
                {pages
                  .filter((p) =>
                    tab === 1
                      ? sections.includes(p.slug) || people.includes(p.slug)
                      : !sections.includes(p.slug) && !people.includes(p.slug),
                  )
                  .map((p) => (
                    <details key={p.slug}>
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
            {tab === 2 && (
              <form
                className="paper"
                onSubmit={(e) => {
                  e.preventDefault();
                  const starts = new Date(
                    String(new FormData(e.currentTarget).get("time")),
                  );
                  if (starts <= new Date()) return show("Choose a future time");
                  db.from("slots")
                    .insert({ starts: starts.toISOString() })
                    .then(done);
                }}
              >
                <label>
                  Local time
                  <input type="datetime-local" required name="time" />
                </label>
                <button className="btn">Add slot</button>
              </form>
            )}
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
            {tab >= 6 && tab <= 9 && !rows.length && (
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
                        Progress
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
                {tab === 2 && (
                  <button
                    className="btn"
                    onClick={() =>
                      db
                        .from("slots")
                        .update({ available: !r.available })
                        .eq("starts", r.starts)
                        .then(done)
                    }
                  >
                    {r.available ? "Block" : "Reopen"}
                  </button>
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
                {tab === 4 && (
                  <>
                    {new Date(r.at).toLocaleString()} · {r.event} · {r.subject}{" "}
                    · {r.actor || "API"}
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
