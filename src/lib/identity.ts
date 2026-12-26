import type { Page } from "../pages/ShowcaseIndex";

export const people = ["hetu", "urav"];
// Match only unchanged defaults from earlier deployments. Keep the existing bio URLs.
const editions: Record<string, [string, string]> = {
  about: [
    "We’re Hetu and Urav. The H in Hueman is for Hetu, the U for Urav. Hue is the colour we see in each story. Sometimes it’s the red your mum wore. Sometimes it’s the last bit of sunlight on a face you know by heart.",
    "We’re Hetu and Uravi. We started by taking pictures of our friends. Somewhere between the two cameras we realised we were looking for the same thing. What would make this photograph mean something to the person in it?\n\nThat’s how we found Hueman. H for Hetu, U for Uravi, and hue for the colour we see in a story. Sometimes a whole day comes back to you through one shade of purple.",
  ],
  mission: [
    "To keep the small details of a changing life in view. A familiar hand on a shoulder. The way someone looks back before walking on.",
    "We want the person in the photograph to have a voice in the story. At a graduation we ask why you picked that field. When you’re building a brand we ask what made you start. Your answers shape what we photograph and what we keep in the film.",
  ],
  experience: [
    "We begin with a conversation about who you are and what you want to remember. Together we choose a setting, plan the light and leave space for the unexpected. Your private gallery brings the finished work home.",
    "We sit down with you and record a conversation. Tell us where it began, who was there, or what almost made you change your mind. We weave your own words into a short film alongside the photographs.\n\nWe both photograph. Between us we carry a Sony α7 III and a Canon EOS R8, with different lenses and two ways of seeing the same moment.",
  ],
  home: [
    "Photography and film by Hetu & Urav",
    "Documentary photography & interview films by Hetu and Uravi",
  ],
  himanee: [
    "A graduation portrait holds two moments together. For Himanee, the cap and gown mark the end of a familiar routine and the first day of choosing what comes next.",
    "Hunter College · June 2026\n\nA purple gown against the green of the trees. A red apple on a graduation cap. And in between the portraits, a phone call that made Himanee smile.",
  ],
};
const shared =
  "We’re Hetu and Uravi. We started out taking pictures of our friends. What we both wanted to keep was that look you give a friend just before you start laughing. The kind of picture you can almost hear.\n\nThat’s how Hueman began. H for Hetu, U for Uravi, and hue for the colour that brings a memory back. Now we bring a question to every shoot. What led you here? We record your answer and cut it into a short film, so the voice telling your story is yours.";
const headline = "We photograph the day. You tell the story in your own voice.";
const captions: Record<string, string> = {
  himanee:
    "A graduation cap made for a teacher and a phone call between portraits.",
  parampara: "What does tradition look like through Milli Patel’s eyes?",
};
export function brand(p: Page): Page {
  if (
    p.teaser == null &&
    Object.prototype.hasOwnProperty.call(captions, p.slug)
  )
    p = { ...p, teaser: captions[p.slug] };
  if (p.slug === "home" && p.body === editions.home[1])
    return { ...p, body: headline };
  if (
    p.slug === "about" &&
    [editions.about[0], editions.about[1]].includes(p.body)
  )
    return { ...p, body: shared };
  const edition = editions[p.slug];
  const legacy =
    (p.slug === "about" &&
      p.body ===
        "We are MIXOFUS, the photographers behind Hueman. We make portraits with people, giving them room to move, pause and find a gesture that feels like their own.") ||
    (p.slug === "home" && p.body === "Photography and film by MIXOFUS");
  if (edition && (legacy || p.body === edition[0]))
    return {
      ...p,
      body:
        p.slug === "about" ? shared : p.slug === "home" ? headline : edition[1],
    };
  if (p.slug === "urav" && p.title === "Urav") return { ...p, title: "Uravi" };
  return p;
}
export function editablePages(rows: Page[]) {
  const pages = rows.map(brand);
  for (const slug of people)
    if (!pages.some((p) => p.slug === slug))
      pages.push({
        slug,
        title: slug === "hetu" ? "Hetu" : "Uravi",
        body: "",
        published: false,
        film: "",
        showcase: "",
      });
  return pages;
}

export function previewPages() {
  const titles: Record<string, string> = {
    home: "The Human Experience",
    about: "About us",
    mission: "Our mission",
    experience: "The Human Experience",
    himanee: "Himanee’s graduation",
  };
  return Object.entries(titles).map(([slug, title]) => ({
    slug,
    title,
    body: editions[slug][1],
    showcase: "",
    film: "",
    published: true,
  }));
}
