import { Wordmark, Reels } from "../Brand";
import { useRef, useState } from "react";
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
            "U is for Urav.",
            "Hue is the colour we see in your story.",
          ][focus]
        }
      </p>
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
  const start = useRef(0);
  const move = (n: number) =>
    select((i) => (i + n + images.length) % images.length);
  return (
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
  );
}
