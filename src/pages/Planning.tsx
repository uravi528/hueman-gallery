import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import type { Gallery } from "../lib/types";
import type { Inquiry } from "./Calendar";
export function Planning({
  g,
  patch,
}: {
  g: Gallery;
  patch: (v: Partial<Gallery>) => Promise<boolean>;
}) {
  const [entries, set] = useState<Inquiry[]>([]);
  const [draft, write] = useState(g.private_draft ?? g.plan ?? "");
  const [id, link] = useState(g.inquiry_id || "");
  const [price, quote] = useState(String(g.quote_usd ?? ""));
  const [status, say] = useState("");
  const entry = entries.find((r) => r.id === id);
  useEffect(() => {
    supabase
      .from("inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => (error ? say(error.message) : set(data)));
  }, []);
  const ready = "private_draft" in g;
  return (
    <section className="brief">
      <h3>Session brief</h3>
      <label>
        Client inquiry
        <select value={id} onChange={(e) => link(e.target.value)}>
          <option value="">Choose a request</option>
          {entries.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} · {r.email} · {r.message.slice(0, 36)}
            </option>
          ))}
        </select>
      </label>
      {entry && (
        <aside>
          <strong>Client vision · Studio only</strong>
          <p style={{ whiteSpace: "pre-wrap" }}>{entry.message}</p>
          <button
            className="btn"
            onClick={() =>
              write(
                [
                  draft,
                  entry.message.match(
                    /^Vision · (.*(?:\n(?!Referral · ).*)*)/m,
                  )?.[1] || entry.message.split("\n")[0],
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              )
            }
          >
            Add vision to draft
          </button>
        </aside>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const publish =
            (e.nativeEvent as SubmitEvent).submitter?.getAttribute("name") ===
            "publish";
          if (
            publish &&
            !confirm("Replace the plan visible to this client with the draft?")
          )
            return;
          const ok = await patch({
            ...(ready
              ? {
                  private_draft: draft,
                  quote_usd: price === "" ? null : Number(price),
                  inquiry_id: id || null,
                }
              : {}),
            ...(publish ? { plan: draft } : {}),
          });
          say(
            ok
              ? publish
                ? "Client plan updated."
                : "Private draft and quote saved."
              : "Could not save. Check the gallery status.",
          );
        }}
      >
        <label>
          Session price · USD · Studio only
          <input
            type="number"
            min="0"
            max="99999999.99"
            step=".01"
            value={price}
            disabled={!ready}
            onChange={(e) => quote(e.target.value)}
          />
        </label>
        <label>
          Shoot plan draft
          <textarea
            value={draft}
            onChange={(e) => write(e.target.value)}
            placeholder="Meeting point, timing, people and photographs to make…"
          />
        </label>
        {ready ? (
          <button className="btn" name="draft">
            Save privately
          </button>
        ) : (
          <p>
            Run planning.sql in staging to save private drafts, prices and
            inquiry links.
          </p>
        )}
        <button className="btn solid" name="publish">
          Share plan with client
        </button>
        <p role="status">{status}</p>
      </form>
      <details>
        <summary>Current client plan</summary>
        <p>{g.plan || "No plan shared yet."}</p>
      </details>
      <label>
        Stage shown in the client portal
        <select
          value={g.progress || "Planning"}
          onChange={(e) => patch({ progress: e.target.value })}
        >
          {[
            ...new Set(
              [
                "Planning",
                "Photographed",
                "Editing",
                "Proofing",
                "Delivered",
                g.progress,
              ].filter(Boolean),
            ),
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
    </section>
  );
}
