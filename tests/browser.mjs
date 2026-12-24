import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
process.env.VITE_SUPABASE_URL = "https://local-test.invalid";
process.env.VITE_SUPABASE_ANON_KEY = "local-test";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5187, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  const start = "2099-05-01T15:00:00Z";
  let inquiry, saved;
  await page.route("**/*", (route) => {
    const req = route.request();
    if (!req.url().startsWith("http://127.0.0.1:5187/")) return route.abort();
    if (!req.url().endsWith("/api/hueman")) return route.continue();
    const b = req.postDataJSON();
    if (b.action === "inquire") inquiry = b;
    if (b.action === "save") saved = b;
    const json =
      b.action === "site"
        ? {
            pages: [
              {
                slug: "home",
                title: "The Human Experience",
                body: "Photography and film by MIXOFUS",
              },
              {
                slug: "about",
                title: "Who we are",
                body: "Our own introduction",
              },
              { slug: "hetu", title: "Hetu", body: "Hetu's story" },
              { slug: "urav", title: "Urav", body: "Urav's story" },
              { slug: "himanee", title: "Graduation", body: "Himanee" },
            ],
            galleries: [],
            slots: [{ starts: start }],
            urls: {},
          }
        : b.action === "portal"
          ? b.code === "correct"
            ? {
                g: {
                  favorites: [],
                  default_theme: "light",
                  default_size: "small",
                  progress: "Planning",
                  client_notes: "",
                  title: "Test client",
                  allow_downloads: false,
                },
                photos: [{ id: "one", thumb_path: "thumb" }],
                urls: {
                  thumb:
                    "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
                },
              }
            : { locked: true }
          : { ok: true };
    return route.fulfill({ json });
  });
  await page.goto("http://127.0.0.1:5187/");
  await page.locator("h1").waitFor();
  assert.equal(await page.locator(".signature").innerText(), "hueman.");
  assert.equal(
    await page.locator(".contact-links a").first().getAttribute("href"),
    "https://www.instagram.com/hueman.story/",
  );
  assert.equal(
    await page.locator(".contact-links a").last().getAttribute("href"),
    "mailto:huemanstory2181@gmail.com",
  );
  assert.equal(await page.locator("main a[href$='/reels/']").count(), 1);
  assert.equal(
    await page.locator(".caption small").textContent(),
    "Photography and film by Hetu & Urav",
  );
  assert.equal(await page.locator(".bios a").count(), 2);
  assert.equal(await page.locator("#work a").count(), 1);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByText("Who we are").click();
  await page.getByText("Our own introduction").waitFor();
  await page.getByRole("button", { name: "H", exact: true }).click();
  await page.getByText("H is for Hetu.").waitFor();
  await page.getByRole("button", { name: "U", exact: true }).click();
  await page.getByText("U is for Urav.").waitFor();
  await page.locator(".signature").click();
  await page.locator("#work").waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".switch").click();
  await page.getByText("Graduation").click();
  await page.getByText("Himanee", { exact: true }).waitFor();
  await page.getByText("Inquire").click();
  await page.locator(".choices button").first().click();
  await page.locator(".choices").last().locator("button").click();
  await page.fill("[name=name]", "Test");
  await page.fill("[name=email]", "user@example.org");
  await page.fill("[name=message]", "Graduation");
  await page.getByText("Request booking").click();
  await page.getByText(/Request received/).waitFor();
  assert.equal(Date.parse(inquiry.starts), Date.parse(start));
  await page.goto("http://127.0.0.1:5187/g/test");
  await page.fill("[type=password]", "correct");
  await page.getByText("Enter gallery").click();
  await page.locator("summary").click();
  await page.fill("textarea", "At sunset");
  await page.getByText("Pick favorites").click();
  await page.locator(".shot").first().click();
  await page.getByText("Save notes & favorites").click();
  await page.getByText("Saved for this gallery").waitFor();
  assert.deepEqual(saved.favorites, ["one"]);
  assert.equal(saved.notes, "At sunset");
  assert.equal(await page.locator(".dl").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Mobile navigation, inquiry, access gate, favorites, notes and view-only controls passed",
  );
} finally {
  await browser.close();
  await server.close();
}
