import { SecretField, codeError } from "./Access";
import { Wordmark } from "../Brand";
import { useEffect, useState, useRef } from "react";
import { originalOrigin } from "../lib/galleryLinks";
import { Link, useNavigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { makeSlug } from "../lib/image";
import type { Gallery } from "../lib/types";

export default function Dashboard({ session }: { session: Session }) {
  const [galleries, setGalleries] = useState<Gallery[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, filter] = useState("");
  const [error, show] = useState("");
  const visible = galleries.filter((g) =>
    [g.title, g.location, g.client_name, g.shoot_date]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const nav = useNavigate();

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const { data, error } = await supabase
      .from("galleries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) show(error.message);
    setGalleries((data as Gallery[]) ?? []);
    setLoading(false);
  }

  const dialog = useRef<HTMLDialogElement>(null);
  const [creating, mode] = useState(false);
  const [secret, setSecret] = useState("");
  const [message, report] = useState("");
  const [busy, wait] = useState(false);
  function open(create: boolean) {
    mode(create);
    setSecret("");
    report("");
    dialog.current?.showModal();
  }
  async function submit(form: HTMLFormElement) {
    if (busy) return;
    const fields = new FormData(form);
    const title = String(fields.get("title") || "").trim();
    if (creating && !title) return report("Enter a gallery name.");
    if (creating && secret && codeError(secret))
      return report("Use at least 8 characters and at most 72 bytes.");
    if (!creating && secret !== fields.get("repeat"))
      return report("Passwords do not match.");
    wait(true);
    try {
      if (!creating) {
        const { error } = await supabase.auth.updateUser({ password: secret });
        if (error) return report(error.message);
        show("Password updated.");
      } else {
        const { data, error } = await supabase
          .from("galleries")
          .insert({
            owner_id: session.user.id,
            title,
            slug: makeSlug(title),
            client_name: fields.get("client"),
            location: fields.get("location"),
            shoot_date: fields.get("date") || null,
            access_code: secret.trim() || null,
          })
          .select("id,code_hash")
          .single();
        if (error) return report(error.message);
        nav("/manage/" + data.id);
      }
      dialog.current?.close();
    } finally {
      wait(false);
    }
  }
  return (
    <div className="app">
      <dialog
        ref={dialog}
        className="studio-dialog"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          setSecret("");
          dialog.current?.querySelector("form")?.reset();
        }}
      >
        <form
          className="paper"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(e.currentTarget);
          }}
        >
          <h2 className="serif">
            {creating ? "New gallery" : "Set Studio password"}
          </h2>
          {creating ? (
            <>
              <label>
                Gallery name
                <input name="title" required />
              </label>
              <label>
                Client name
                <input name="client" />
              </label>
              <label>
                Location
                <input name="location" />
              </label>
              <label>
                Shoot date
                <input type="date" name="date" />
              </label>
              <SecretField
                label="Optional access code"
                auto="new-password"
                value={secret}
                change={setSecret}
                minimum={8}
                required={false}
              />
              <p>
                Use 8 or more characters. Save the code before continuing and
                send it separately. Leave blank for link-only access.
              </p>
            </>
          ) : (
            <>
              <SecretField
                label="New password"
                auto="new-password"
                value={secret}
                change={setSecret}
                minimum={12}
              />
              <label>
                Confirm password
                <input
                  name="repeat"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                />
              </label>
              <p>Use at least 12 characters.</p>
            </>
          )}
          <p role="status">{message}</p>
          <button className="btn solid" disabled={busy}>
            {creating ? "Create gallery" : "Save password"}
          </button>
          <button
            className="btn"
            type="button"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
        </form>
      </dialog>
      <header>
        <div className="bar">
          <div>
            <div className="brand serif">
              <Wordmark />
            </div>
            <div className="brand-sub">photographer studio</div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn" onClick={() => open(false)}>
              Set password
            </button>
            <button className="btn" onClick={() => supabase.auth.signOut()}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="page fade">
        <div className="page-head">
          <div>
            <h1 className="serif">Your galleries</h1>
            <div className="sub">{session.user.email}</div>
          </div>
          <button className="btn solid" onClick={() => open(true)}>
            + New gallery
          </button>
        </div>

        <div className="studio-tools">
          <input
            type="search"
            aria-label="Search galleries"
            placeholder="Find a gallery, client or location"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
          {location.origin !== originalOrigin && (
            <a
              className="btn"
              href={originalOrigin + "/"}
              target="_blank"
              rel="noreferrer"
            >
              Manage original galleries ↗
            </a>
          )}
          <Link className="btn" to="/client">
            Client portal ↗
          </Link>
        </div>
        {error && <p role="alert">{error}</p>}
        {search && !visible.length && <p>No matching galleries.</p>}
        {loading ? (
          <div className="empty">Loading…</div>
        ) : (
          <div className="grid-cards">
            {visible.map((g) => (
              <div key={g.id} className="gcard">
                <h3 className="serif">
                  <Link to={"/manage/" + g.id}>{g.title}</Link>
                </h3>
                <div className="gmeta">
                  {g.client_name && (
                    <>
                      {g.client_name}
                      <br />
                    </>
                  )}
                  {[g.location, g.shoot_date].filter(Boolean).join(" · ") ||
                    "No details yet"}
                </div>
                <div className="tags">
                  {g.allow_downloads ? (
                    <span className="tag live">Downloads on</span>
                  ) : (
                    <span className="tag">View-only</span>
                  )}
                  {g.code_hash && <span className="tag">Code-locked</span>}
                  <span className="tag">{g.default_theme}</span>
                </div>
                <div className="quick">
                  <Link to={"/manage/" + g.id}>Edit</Link>
                  <Link to={"/g/" + g.slug} target="_blank" rel="noreferrer">
                    Client view ↗
                  </Link>
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          location.origin + "/g/" + g.slug,
                        );
                        alert("Private link copied");
                      } catch {
                        alert(
                          "Copy the private link from Edit → Sharing & access",
                        );
                      }
                    }}
                  >
                    Copy link
                  </button>
                </div>
              </div>
            ))}
            <button className="gcard add" onClick={() => open(true)}>
              <svg viewBox="0 0 24 24">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New gallery
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
