import { useState } from "react";
import { Link } from "react-router-dom";
import { Wordmark, Email } from "../Brand";
import { clientDestination } from "../lib/galleryLinks";

export default function ClientEntrance() {
  const [error, setError] = useState("");
  return (
    <main className="app entry">
      <Link className="brand" to="/">
        <Wordmark />
      </Link>
      <section className="entry-panel">
        <div className="entry-title">
          <small>Private client portal · Step 1</small>
          <h1>Back to your story.</h1>
        </div>
        <form
          className="paper"
          onSubmit={(e) => {
            e.preventDefault();
            const target = clientDestination(
              String(new FormData(e.currentTarget).get("gallery")),
            );
            if (!target)
              return setError(
                "Paste the private /g/ link from your photographer. Public previews and access codes won’t work here.",
              );
            window.location.assign(target);
          }}
        >
          <label>
            Private gallery link
            <input
              name="gallery"
              placeholder="Paste your link here"
              autoComplete="off"
              required
              onChange={() => setError("")}
            />
          </label>
          <p>
            Paste the full private link we sent you. If a code is required,
            enter it on the next screen. No account needed.
          </p>
          {error && <p role="alert">{error}</p>}
          <button className="btn solid">Open my gallery →</button>
          <p>
            Lost your link? <Email />
          </p>
        </form>
      </section>
      <Link to="/studio">Photographer Studio ↗</Link>
    </main>
  );
}
