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
      <Link className="desk-studio" to="/pricing">
        Pricing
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
            ["/pricing", "Pricing"],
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

export function NameStory({
  images,
  hue,
}: {
  images: string[];
  hue?: string | null;
}) {
  const [focus, set] = useState(2);
  return (
    <section className={"origin tone" + focus}>
      {images.length > 0 && (
        <div className="proofs" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <img
              loading="lazy"
              className={i === focus ? "picked" : ""}
              key={i}
              src={images[i === 2 ? 0 : (i + 1) % images.length]}
              alt=""
            />
          ))}
        </div>
      )}
      <div>
        <small>Inside our name &nbsp; / &nbsp; 0{focus + 1}</small>
        <div className="letters" aria-label="The meaning of Hueman">
          {["H", "U", "Hue"].map((word, i) => (
            <button
              key={word}
              aria-label={word}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") set(i);
              }}
              aria-pressed={focus === i}
              onClick={() => set(i)}
            >
              {"hue"[i]}
            </button>
          ))}
          <span>man.</span>
        </div>
        <p aria-live="polite" key={focus}>
          {
            [
              "H is for Hetu.",
              "U is for Uravi.",
              hue ||
                "Hue is the colour that takes you back to the story behind each photograph.",
            ][focus]
          }
        </p>
        <small>Tap h, u or e</small>
      </div>
    </section>
  );
}

export function Opening({
  images,
  title,
  body,
}: {
  images: string[];
  title: string;
  body: string;
}) {
  const [slide, select] = useState(0);
  const [playing, play] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    if (images.length < 2 || !playing) return;
    const tick = setInterval(() => {
      if (!document.hidden) select((i) => (i + 1) % images.length);
    }, 5500);
    return () => clearInterval(tick);
  }, [playing, images.length]);
  const start = useRef(0);
  const move = (n: number) =>
    select((i) => (i + n + images.length) % images.length);
  return (
    <div className="cinema">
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
          <a href="#work">Explore stories</a>
        </div>
        {images.length > 1 && (
          <div className="advance">
            <button onClick={() => play(!playing)}>
              {playing ? "Pause" : "Play"}
            </button>
            <button aria-label="Previous photograph" onClick={() => move(-1)}>
              Prev
            </button>
            <span aria-live={playing ? "off" : "polite"}>
              {slide + 1} / {images.length}
            </span>
            <button aria-label="Next photograph" onClick={() => move(1)}>
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
