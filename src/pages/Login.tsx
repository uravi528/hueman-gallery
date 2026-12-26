import { SecretField } from "./Access";
import { Link } from "react-router-dom";

import { Wordmark } from "../Brand";
import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"password" | "link">("password");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function signInPassword() {
    if (!email.trim() || !password) return;
    setBusy(true);
    setMsg("");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (error)
      setMsg(
        error.code === "invalid_credentials" ||
          /invalid login credentials/i.test(error.message)
          ? "This Studio couldn’t match that email and password. Importing galleries doesn’t transfer logins. Try your personal Studio account or request an email link for an invited address."
          : error.message,
      );
    // On success the auth listener in App.tsx swaps the screen automatically.
  }

  async function sendLink() {
    if (!email.trim()) return;
    setBusy(true);
    setMsg("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin + "/studio",
      },
    });
    setBusy(false);
    setMsg(
      error
        ? /signups? not allowed|signup_disabled/i.test(
            error.message + " " + error.code,
          )
          ? "This Studio needs an invitation first. Check your email address or ask the owner to add you in Supabase Authentication for this site."
          : error.message
        : "Open the newest link in your inbox. If it opens the homepage, choose Photographer Studio from the menu.",
    );
  }

  const usingPassword = mode === "password";
  return (
    <main className="app entry">
      <Link to="/" className="brand">
        <Wordmark />
      </Link>
      <section className="entry-panel">
        <div className="entry-title">
          <small>Hetu &amp; Uravi</small>
          <h1>Photographer Studio</h1>
        </div>
        <form
          className="paper"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void (usingPassword ? signInPassword() : sendLink());
          }}
        >
          <div className="choices">
            {(["password", "link"] as const).map((m) => (
              <button
                type="button"
                key={m}
                disabled={busy}
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m);
                  setMsg("");
                  setPassword("");
                }}
              >
                {m === "password" ? "Password" : "Email link"}
              </button>
            ))}
          </div>
          <label>
            Studio email
            <input
              type="email"
              autoComplete="username"
              value={email}
              required
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {usingPassword ? (
            <SecretField
              label="Password"
              value={password}
              change={setPassword}
            />
          ) : (
            <p>
              Use your invited photographer email. After you sign in, choose Set
              password in Galleries.
            </p>
          )}
          <button className="btn solid" disabled={busy}>
            {busy
              ? "Please wait…"
              : usingPassword
                ? "Sign in"
                : "Send sign-in link"}
          </button>
          {usingPassword && (
            <button
              type="button"
              className="auth-switch"
              onClick={() => {
                setMode("link");
                setPassword("");
                setMsg("");
              }}
            >
              Forgot password? Email me a link
            </button>
          )}
          <p role="status">{msg}</p>
          <div className="entry-links">
            <Link to="/client">Client portal</Link>
          </div>
        </form>
      </section>
    </main>
  );
}
