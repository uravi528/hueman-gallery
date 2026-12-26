import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useState, useEffect } from "react";
import { supabase as target } from "../lib/supabase";
import { copyGallery } from "../lib/importGallery";
import type { Gallery } from "../lib/types";
import { Link } from "react-router-dom";

export default function ImportGallery({ owner }: { owner: string }) {
  const [connection, set] = useState<{
    db: SupabaseClient;
    items: Gallery[];
  }>();
  useEffect(
    () => () => {
      if (connection) void connection.db.auth.stopAutoRefresh();
    },
    [connection],
  );
  const [status, say] = useState("");
  const [confirmed, confirmTarget] = useState(false);
  const [busy, wait] = useState(false);
  const [complete, finish] = useState("");
  const [selected, choose] = useState("");
  async function run(task: () => Promise<void>) {
    wait(true);
    say("");
    finish("");
    try {
      await task();
    } catch (e) {
      say(
        (e as Error).message ||
          "Connection failed. Check the project and try again.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="paper">
      <p>
        Copy photographs from your original Supabase account into this Studio.
        Only galleries owned by the old login appear. Originals stay in place.
      </p>
      <p>Destination · {new URL(import.meta.env.VITE_SUPABASE_URL).hostname}</p>
      {!connection ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            const url = String(f.get("project")).trim().replace(/\/$/, "");
            const key = String(f.get("key")).trim();
            void run(async () => {
              if (
                !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) ||
                url === new URL(import.meta.env.VITE_SUPABASE_URL).origin
              )
                throw Error(
                  "Use the original project URL, different from this Studio.",
                );
              if (
                !key.startsWith("sb_publishable_") &&
                !(
                  key.startsWith("eyJ") &&
                  JSON.parse(
                    atob(
                      key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"),
                    ),
                  ).role === "anon"
                )
              )
                throw Error("Only use a publishable or anon key.");
              const db = createClient(url, key, {
                auth: {
                  persistSession: false,
                  autoRefreshToken: true,
                  detectSessionInUrl: false,
                  storageKey: "hueman-source",
                },
              });
              const { data, error } = await db.auth.signInWithPassword({
                email: String(f.get("email")).trim(),
                password: String(f.get("password")),
              });
              if (error || !data.user)
                throw Error(
                  "Check the email and password for the original project.",
                );
              form.reset();
              const items = await db
                .from("galleries")
                .select(
                  "id,slug,title,client_name,location,shoot_date,public_slug,intro_heading,intro_text,default_theme,default_size,cover_path",
                )
                .eq("owner_id", data.user.id)
                .throwOnError();
              set({ db, items: items.data as Gallery[] });
            });
          }}
        >
          <label>
            Original project URL
            <input
              required
              type="url"
              name="project"
              placeholder="https://yourproject.supabase.co"
            />
          </label>
          <label>
            Original publishable or anon key
            <input required name="key" autoComplete="off" />
          </label>
          <label>
            Original photographer email
            <input required name="email" type="email" />
          </label>
          <label>
            Original password
            <input
              required
              name="password"
              type="password"
              autoComplete="off"
            />
          </label>
          <button className="btn solid" disabled={busy}>
            Find my galleries
          </button>
        </form>
      ) : (
        <>
          <label>
            Original gallery
            <select
              disabled={busy}
              value={selected}
              onChange={(e) => {
                choose(e.target.value);
                finish("");
                say("");
              }}
            >
              <option value="">Choose a gallery</option>
              {connection.items.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn"
            disabled={!selected || busy}
            onClick={() =>
              run(async () => {
                async function ids(client: SupabaseClient) {
                  const found = new Set<string>();
                  for (let i = 0; ; i += 250) {
                    const { data } = await client
                      .from("photos")
                      .select("id")
                      .eq("gallery_id", selected)
                      .order("id")
                      .range(i, i + 249)
                      .throwOnError();
                    for (const row of data) found.add(row.id);
                    if (data.length < 250) return found;
                  }
                }
                const [before, after] = await Promise.all([
                  ids(connection.db),
                  ids(target),
                ]);
                const shared = [...before].filter((id) => after.has(id)).length;
                say(
                  before.size +
                    " original records · " +
                    after.size +
                    " in Studio · " +
                    (before.size - shared) +
                    " only in original · " +
                    (after.size - shared) +
                    " only in Studio. Compared IDs only. No files changed.",
                );
              })
            }
          >
            Compare photo counts
          </button>
          {!connection.items.length && (
            <p>No galleries owned by this account.</p>
          )}
          <p>
            Use Wi-Fi and check your storage allowance. Each original and
            thumbnail is read back for verification. Copies start private with
            downloads off. Set a new code before sharing.
          </p>
          <label>
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => confirmTarget(e.target.checked)}
            />{" "}
            I checked the destination above is my private staging project.
          </label>
          <button
            className="btn solid"
            disabled={busy || !selected || !confirmed}
            onClick={() =>
              run(async () => {
                const g = connection.items.find((x) => x.id === selected)!;
                const n = await copyGallery(
                  connection.db,
                  target,
                  g,
                  owner,
                  say,
                );
                finish(g.id);
                say(n + " originals and " + n + " previews verified.");
              })
            }
          >
            Copy or resume
          </button>
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              set(undefined);
              say("");
              finish("");
              choose("");
            }}
          >
            Disconnect
          </button>
        </>
      )}
      <p role="status">{status}</p>
      {complete && (
        <Link to={"/manage/" + complete + "#section-5"}>
          Review photographs
        </Link>
      )}
    </div>
  );
}
