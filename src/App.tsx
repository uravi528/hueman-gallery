import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import ClientEntrance from "./pages/ClientEntrance";
import Login from "./pages/Login";
import Studio from "./pages/Studio";
import { useLocation } from "react-router-dom";
import GalleryEditor from "./pages/GalleryEditor";
import ClientGallery from "./pages/ClientGallery";
import Showcase from "./pages/Showcase";
import ShowcaseIndex from "./pages/ShowcaseIndex";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setSession(s),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  const { pathname } = useLocation();
  const [dark, toggle] = useState(
    () => localStorage.getItem("theme") === "dark",
  );
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  const staff = session?.user.app_metadata.hueman_role === "photographer";
  if (!ready) return <div className="boot">Loading…</div>;

  return (
    <>
      {!pathname.startsWith("/g/") && (
        <button className="switch" onClick={() => toggle(!dark)}>
          {dark ? "☀ Light" : "☾ Dark"}
        </button>
      )}
      <Routes>
        <Route path="/client" element={<ClientEntrance />} />
        <Route
          path="/stories/experience"
          element={<Navigate replace to="/stories/about" />}
        />
        <Route path="/stories/:slug" element={<ShowcaseIndex />} />
        <Route path="/pricing" element={<ShowcaseIndex />} />
        <Route path="/book" element={<ShowcaseIndex />} />
        <Route path="/" element={<ShowcaseIndex />} />
        {/* Public client gallery — full set, opened via the private share link */}
        <Route path="/g/:slug" element={<ClientGallery key={pathname} />} />

        {/* Public sneak-peek showcase — hand-picked photos only */}
        <Route path="/showcase" element={<ShowcaseIndex />} />
        <Route path="/p/:publicSlug" element={<Showcase key={pathname} />} />

        {/* Owner area */}
        <Route
          path="/login"
          element={session ? <Navigate to="/studio" /> : <Login />}
        />
        <Route
          path="/studio"
          element={
            session ? (
              staff ? (
                <Studio session={session} />
              ) : (
                <button className="btn" onClick={() => supabase.auth.signOut()}>
                  Photographer role required · Sign out
                </button>
              )
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/manage/:id"
          element={
            staff ? <GalleryEditor key={pathname} /> : <Navigate to="/login" />
          }
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}
