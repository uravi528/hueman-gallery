import "@fontsource/dm-sans/latin-900.css";
const instagram = "https://www.instagram.com/hueman.story/";
const email = "huemanstory2181@gmail.com";

export function Wordmark() {
  return (
    <span className="wordmark">
      hu<span>e</span>man.
    </span>
  );
}

export function Reels() {
  return (
    <a href={instagram + "reels/"} target="_blank" rel="noopener noreferrer">
      Films on Instagram
    </a>
  );
}

export function Email() {
  return <a href={"mailto:" + email}>{email}</a>;
}

export function ContactLinks() {
  return (
    <div className="contact-links">
      <a href={instagram} target="_blank" rel="noopener noreferrer">
        @hueman.story
      </a>
      <Reels />
      <Email />
    </div>
  );
}
