import { Wordmark, Reels } from "../Brand";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

export function Masthead() {
  const menu = useRef<HTMLDialogElement>(null);
  return (
    <div className="mast">
      <Link to="/" className="signature">
        <Wordmark />
      </Link>
      <Link className="desk-studio" to="/studio">
        Studio
      </Link>
      <Link to="/client">Client portal</Link>
      <Link to="/book">Inquire</Link>
      <button aria-label="Open menu" onClick={() => menu.current?.showModal()}>
        <i />
        <i />
      </button>
      <dialog aria-label="Navigation" ref={menu}>
        <button aria-label="Close menu" onClick={() => menu.current?.close()}>
          ×
        </button>
        <div>
          {[
            ["/", "Home"],
            ["/showcase", "Stories"],
            ["/stories/about", "Who we are"],
            ["/stories/experience", "The Human Experience"],
            ["/book", "Contact"],
            ["/client", "Client portal"],
            ["/studio", "Photographer Studio"],
          ].map(([url, title]) => (
            <Link key={url} onClick={() => menu.current?.close()} to={url}>
              {title}
            </Link>
          ))}
          <Reels />
        </div>
      </dialog>
    </div>
  );
}

export function NameStory() {
  const [focus, set] = useState(2);
  return (
    <section className={"origin tone" + focus}>
      <small>Inside our name</small>
      <div className="letters" aria-label="The meaning of Hueman">
        {["H", "U", "Hue"].map((word, i) => (
          <button key={word} aria-pressed={focus === i} onClick={() => set(i)}>
            {word}
          </button>
        ))}
      </div>
      <p aria-live="polite" key={focus}>
        {
          [
            "H is for Hetu.",
            "U is for Uravi.",
            "Hue is the colour we see in your story.",
          ][focus]
        }
      </p>
    </section>
  );
}

export function Opening({
  images,
  collection,
  title,
  body,
}: {
  images: string[];
  collection: { image: string; url: string; title: string | undefined }[];
  title: string;
  body: string;
}) {
  const [slide, select] = useState(0);
  const [playing, play] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [collage, arrange] = useState(false);
  useEffect(() => {
    if (images.length < 2 || !playing || collage) return;
    const tick = setInterval(() => {
      if (!document.hidden) select((i) => (i + 1) % images.length);
    }, 7500);
    return () => clearInterval(tick);
  }, [playing, collage, images.length]);
  const start = useRef(0);
  const move = (n: number) =>
    select((i) => (i + n + images.length) % images.length);
  return (
    <div className="cinema">
      {collection.length > 0 && (
        <button
          className="view-mode"
          aria-pressed={collage}
          onClick={() => arrange(!collage)}
        >
          {collage ? "Return to film" : "Explore contact sheet"}
        </button>
      )}
      {collage ? (
        <section className="contact-sheet">
          <h1>Contact sheet</h1>
          <div>
            {collection.map((frame, i) => (
              <Link key={frame.image} to={frame.url}>
                <img src={frame.image} alt={frame.title} />
                <span>
                  {String(i + 1).padStart(2, "0")} / {frame.title}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <section
          className="opening"
          onTouchStart={(e) => (start.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const d = e.changedTouches[0].clientX - start.current;
            if (images.length > 1 && Math.abs(d) > 55) move(d > 0 ? -1 : 1);
          }}
        >
          {images.map((src, i) => (
            <img
              key={src}
              className={i === slide ? "current" : ""}
              src={src}
              alt=""
            />
          ))}
          <div className="caption">
            <small>{body}</small>
            <h1>{title}</h1>
            <a href="#work">Explore stories ↓</a>
          </div>
          {images.length > 1 && (
            <div className="advance">
              <button onClick={() => play(!playing)}>
                {playing ? "Pause" : "Play"}
              </button>
              <button aria-label="Previous photograph" onClick={() => move(-1)}>
                ←
              </button>
              <span aria-live="polite">
                {slide + 1} / {images.length}
              </span>
              <button aria-label="Next photograph" onClick={() => move(1)}>
                →
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
