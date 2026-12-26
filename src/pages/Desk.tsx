import { useState, useEffect } from "react";
import { supabase as db } from "../lib/supabase";
import type { Page } from "./ShowcaseIndex";
import { people } from "../lib/identity";
export type Task = { id: string; title: string; due: string; done: boolean };
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export function useDesk() {
  const [tasks, set] = useState<Task[]>([]),
    [seat, assign] = useState(""),
    [error, warn] = useState(""),
    [pending, count] = useState(0),
    [revision, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    async function fetchDesk() {
      const [a, b, c] = await Promise.all([
        db.from("studio_seats").select("person").maybeSingle(),
        db.from("studio_tasks").select("id,title,due,done").order("due"),
        db
          .from("inquiries")
          .select("id", { count: "exact", head: true })
          .eq("status", "Pending"),
      ]);
      if (!live) return;
      count(c.count || 0);
      if (a.error || b.error)
        return warn(
          "Personal workspace unavailable. Check your connection and apply workspaces.sql in staging.",
        );
      warn("");
      assign(a.data?.person || "");
      set(b.data || []);
    }
    void fetchDesk();
    const timer = setInterval(() => {
      if (!document.hidden) void fetchDesk();
    }, 60000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [revision]);
  return { seat, tasks, pending, error, reload: () => refresh((i) => i + 1) };
}
export type Desk = ReturnType<typeof useDesk>;
export function TaskList({ desk, day }: { desk: Desk; day?: string }) {
  const [msg, say] = useState("");
  if (desk.error) return <p>{desk.error}</p>;
  return (
    <section className="tasks">
      <h2>{day ? "To do on this date" : "My to-do list"}</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          const { error } = await db
            .from("studio_tasks")
            .insert({
              title: String(f.get("task")).trim(),
              due: day || f.get("due"),
            });
          if (error) return say(error.message);
          form.reset();
          say("Task added");
          desk.reload();
        }}
      >
        <input
          required
          name="task"
          aria-label="New task"
          placeholder="Send proofs, plan an interview…"
          maxLength={200}
        />
        {!day && (
          <input
            type="date"
            aria-label="Task date"
            required
            name="due"
            defaultValue={today()}
          />
        )}
        <button className="btn solid">Add task</button>
      </form>
      <p role="status">{msg}</p>
      {desk.tasks
        .filter((t) => !day || t.due === day)
        .map((t) => (
          <label key={t.id}>
            <input
              type="checkbox"
              checked={t.done}
              onChange={async () => {
                const { error } = await db
                  .from("studio_tasks")
                  .update({ done: !t.done })
                  .eq("id", t.id);
                if (error) return say(error.message);
                say("");
                desk.reload();
              }}
            />
            <span>{t.title}</span>
            <small>{t.done ? "Done" : t.due}</small>
          </label>
        ))}
    </section>
  );
}
export function Personal({
  desk,
  pages,
  go,
  children,
}: {
  desk: Desk;
  pages: Page[];
  go: (tab: number) => void;
  children: React.ReactNode;
}) {
  const [message, say] = useState("");
  if (desk.error) return <p>{desk.error}</p>;
  const mine = pages.find((p) => p.slug === desk.seat);
  return (
    <>
      {!desk.seat ? (
        <section className="paper">
          <h2>Whose workspace is this?</h2>
          <p>
            Use your individual photographer login. Each name can be linked to
            one account. Reassignment requires a Supabase administrator.
          </p>
          {people.map((slug) => {
            const name = slug === "hetu" ? "Hetu" : "Uravi";
            return (
              <button
                key={slug}
                className="btn"
                onClick={async () => {
                  if (!confirm("Link this photographer login to " + name + "?"))
                    return;
                  const { error } = await db
                    .from("studio_seats")
                    .insert({ person: slug });
                  if (error)
                    return say(
                      error.code === "23505"
                        ? "That workspace already has a login."
                        : error.message,
                    );
                  say("");
                  desk.reload();
                }}
              >
                {name}
              </button>
            );
          })}
          <p role="status">{message}</p>
        </section>
      ) : (
        <details open>
          <summary>My portrait &amp; biography</summary>
          {children}
        </details>
      )}
      <section className="paper">
        <h2>Recommended next steps</h2>
        {desk.pending > 0 && (
          <button className="btn" onClick={() => go(3)}>
            Review pending inquiries ({desk.pending})
          </button>
        )}
        {mine && !mine.portrait && (
          <p>Add your portrait for the Who we are page.</p>
        )}
        {mine && !mine.published && (
          <p>Finish your bio and mark it published when you’re ready.</p>
        )}
        <button className="btn" onClick={() => go(2)}>
          Check the calendar
        </button>
      </section>
      <TaskList desk={desk} />
    </>
  );
}
