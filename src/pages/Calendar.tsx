import { TaskList, type Desk } from "./Desk";
import { useState, useEffect } from "react";
import { supabase as db } from "../lib/supabase";
export type Inquiry = {
  id: string;
  name: string;
  email: string;
  message: string;
  starts: string | null;
  scheduled_date?: string | null;
  status: string;
};
type Slot = { starts: string; available: boolean };
const dateKey = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const dayOf = (r: Inquiry) =>
  r.starts
    ? dateKey(new Date(r.starts))
    : r.scheduled_date ||
      r.message.match(/^Date · (\d{4}-\d{2}-\d{2})$/m)?.[1] ||
      "";
const clock = (s: string) =>
  new Date(s).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export function Calendar({ desk }: { desk: Desk }) {
  const [requests, set] = useState<Inquiry[]>([]);
  const [slots, times] = useState<Slot[]>([]);
  const [day, pick] = useState(dateKey(new Date()));
  const [msg, say] = useState("");
  const [revision, reload] = useState(0);
  useEffect(() => {
    let live = true;
    Promise.all([
      db
        .from("inquiries")
        .select("*")
        .order("created_at", { ascending: false }),
      db.from("slots").select("*").order("starts"),
    ]).then(([a, b]) => {
      if (!live) return;
      if (a.error || b.error) return say(a.error?.message || b.error!.message);
      set(a.data);
      times(b.data);
    });
    return () => {
      live = false;
    };
  }, [revision]);
  function done({ error }: { error: { message: string } | null }) {
    say(error?.message || "Calendar updated");
    if (!error) reload((i) => i + 1);
  }
  const date = new Date(day + "T12:00");
  const month = (offset: number, n = 1) =>
    new Date(date.getFullYear(), date.getMonth() + offset, n);
  const active = requests.filter(
    (r) => !["Closed", "Declined"].includes(r.status),
  );
  const on = (s: string) =>
    slots.filter((t) => dateKey(new Date(t.starts)) === s);
  function card(r: Inquiry) {
    return (
      <article key={r.id} className="request">
        <strong>{r.name}</strong> · <a href={"mailto:" + r.email}>{r.email}</a>
        <p>
          {r.starts
            ? clock(r.starts)
            : r.scheduled_date
              ? "Scheduled date"
              : dayOf(r)
                ? "Preferred date"
                : "Flexible date"}{" "}
          · {r.status}
        </p>
        {!r.starts && r.message.match(/^Time · (.+)$/m) && (
          <p>{r.message.match(/^Time · (.+)$/m)?.[1]}</p>
        )}
        <details>
          <summary>Vision &amp; contact details</summary>
          <p style={{ whiteSpace: "pre-wrap" }}>{r.message}</p>
        </details>
        <label>
          Request status{" "}
          <select
            value={r.status}
            onChange={(e) =>
              db
                .from("inquiries")
                .update({ status: e.target.value })
                .eq("id", r.id)
                .then(done)
            }
          >
            {["Pending", "Confirmed", "Declined", "Closed"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {!r.starts && r.status === "Pending" && !("scheduled_date" in r) && (
          <p>Apply planning.sql in staging to schedule flexible requests.</p>
        )}
        {!r.starts && "scheduled_date" in r && r.status === "Pending" && (
          <button
            className="btn"
            onClick={() =>
              db
                .from("inquiries")
                .update({ scheduled_date: day })
                .eq("id", r.id)
                .then(done)
            }
          >
            Schedule for {day}
          </button>
        )}
      </article>
    );
  }
  return (
    <section className="agenda">
      <p>
        Client requests appear on the date they chose. Flexible requests stay
        below until you agree on a day. Times use{" "}
        {Intl.DateTimeFormat().resolvedOptions().timeZone}.
      </p>
      <div className="month">
        <button onClick={() => pick(dateKey(month(-1)))}>Previous</button>
        <strong>
          {date.toLocaleDateString([], { month: "long", year: "numeric" })}
        </strong>
        <button onClick={() => pick(dateKey(month(1)))}>Next</button>
      </div>
      <div className="days">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: month(1, 0).getDate() }, (_, i) => {
          const key = dateKey(month(0, i + 1)),
            items = active.filter((r) => dayOf(r) === key),
            open = on(key).filter((t) => t.available).length;
          const tasks = desk.tasks.filter(
            (t) => !t.done && t.due === key,
          ).length;
          return (
            <button
              key={key}
              style={i ? {} : { gridColumnStart: month(0).getDay() + 1 }}
              aria-label={
                key + " · " + items.length + " requests · " + open + " openings"
              }
              aria-pressed={day === key}
              onClick={() => pick(key)}
            >
              {i + 1}
              <span>
                {items.length > 0 && <b>{items.length}</b>}
                {items.length > 0 && (
                  <em>
                    {items[0].name.split(" ")[0]}
                    {items[0].starts ? " · " + clock(items[0].starts) : ""}
                  </em>
                )}
                {open > 0 && <i />}
                {tasks > 0 && (
                  <b className="due-count" aria-label={tasks + " tasks"}>
                    {tasks}
                  </b>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <p>
        Green counts are client requests, red counts are your tasks. A dot marks
        an opening.
      </p>
      <label>
        Jump to date{" "}
        <input
          type="date"
          value={day}
          onChange={(e) => e.target.value && pick(e.target.value)}
        />
      </label>
      <button className="btn" onClick={() => reload((i) => i + 1)}>
        Refresh
      </button>
      <p role="status">{msg}</p>
      <h2>
        {date.toLocaleDateString([], {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
      </h2>
      {active.filter((r) => dayOf(r) === day).map(card)}
      {!active.some((r) => dayOf(r) === day) && (
        <p>No requests for this date.</p>
      )}
      {on(day).map((t) => (
        <div key={t.starts}>
          {clock(t.starts)} · {t.available ? "Open" : "Unavailable"}{" "}
          <button
            className="btn"
            onClick={() =>
              db
                .from("slots")
                .update({ available: !t.available })
                .eq("starts", t.starts)
                .then(done)
            }
          >
            {t.available ? "Block" : "Reopen"}
          </button>
        </div>
      ))}
      <details>
        <summary>Offer a booking time on this date</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new Date(
              day + "T" + new FormData(e.currentTarget).get("hour"),
            );
            if (d <= new Date()) return say("Choose a future time");
            db.from("slots").insert({ starts: d.toISOString() }).then(done);
          }}
        >
          <input aria-label="Opening time" name="hour" type="time" required />
          <button className="btn">Publish opening</button>
        </form>
      </details>
      <TaskList desk={desk} day={day} />
      <h2>Flexible requests</h2>
      {active.filter((r) => !dayOf(r)).map(card)}
      {!active.some((r) => !dayOf(r)) && <p>No undated requests.</p>}
      <details>
        <summary>All dated requests ({active.filter(dayOf).length})</summary>
        {active
          .filter(dayOf)
          .sort((a, b) => dayOf(a).localeCompare(dayOf(b)))
          .map((r) => (
            <button
              className="btn"
              key={r.id}
              onClick={() => {
                pick(dayOf(r));
                document.querySelector(".month")?.scrollIntoView();
              }}
            >
              {dayOf(r)} · {r.name}
            </button>
          ))}
      </details>
    </section>
  );
}
