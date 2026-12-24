import type { Page } from "../pages/ShowcaseIndex";

export const people = ["hetu", "urav"];
export const intro =
  "We’re Hetu and Urav. The H in Hueman is for Hetu, the U for Urav. Hue is the colour we see in each story. Sometimes it’s the red your mum wore. Sometimes it’s the last bit of sunlight on a face you know by heart.";
// Only substitute untouched seed text from the first staging release.
export function brand(p: Page): Page {
  if (
    p.slug === "about" &&
    p.body ===
      "We are MIXOFUS, the photographers behind Hueman. We make portraits with people, giving them room to move, pause and find a gesture that feels like their own."
  )
    return { ...p, body: intro };
  if (p.slug === "home" && p.body === "Photography and film by MIXOFUS")
    return { ...p, body: "Photography and film by Hetu & Urav" };
  return p;
}
export function editablePages(rows: Page[]) {
  const pages = rows.map(brand);
  for (const slug of people)
    if (!pages.some((p) => p.slug === slug))
      pages.push({
        slug,
        title: slug === "hetu" ? "Hetu" : "Urav",
        body: "",
        published: false,
        film: "",
        showcase: "",
      });
  return pages;
}
