import { Wordmark } from "../Brand";
import { editablePages, people } from "../lib/identity";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase as db } from "../lib/supabase";
import Dashboard from "./Dashboard";
import type { Page } from "./ShowcaseIndex";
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
  const tabs = ["Galleries", "Website", "Availability", "Inquiries", "Audit"];
  const [tab, choose] = useState(0);
  const [options, setOptions] = useState<
    { public_slug: string; title: string }[]
  >([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [rows, setRows] = useState<Entry[]>([]);
  const [message, show] = useState("");
  async function load() {
    show("");
    if (!tab) return;
    if (tab === 1) {
      const { data } = await db
        .from("galleries")
        .select("public_slug,title")
        .eq("is_public", true);
      setOptions(data || []);
    }
    const { data, error } = await db
      .from(["", "pages", "slots", "inquiries", "audit_events"][tab])
      .select("*")
      .order(["", "slug", "starts", "created_at", "at"][tab], {
        ascending: tab < 3,
      });
    if (error) return show(error.message);
    if (tab === 1) setPages(editablePages(data as Page[]));
    else setRows(data as Entry[]);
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
        {tabs.map((t, i) => (
          <button
            key={t}
            aria-pressed={tab === i}
            onClick={() => {
              setRows([]);
              choose(i);
            }}
          >
            {t}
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
            {tab === 1 && (
              <>
                <datalist id="published-galleries">
                  {options.map((g) => (
                    <option key={g.public_slug} value={g.public_slug}>
                      {g.title}
                    </option>
                  ))}
                </datalist>
                <details>
                  <summary>＋ New story</summary>
                  <Editor reload={load} />
                </details>
                {pages.map((p) => (
                  <details key={p.slug}>
                    <summary>
                      {p.slug === "about"
                        ? "Who we are"
                        : people.includes(p.slug)
                          ? p.slug === "hetu"
                            ? "Hetu’s bio"
                            : "Urav’s bio"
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
            {rows.map((r) => (
              <article key={r.id || r.starts} className="paper">
                {r.starts && new Date(r.starts).toLocaleString()}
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
                    <p>{r.message}</p>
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
