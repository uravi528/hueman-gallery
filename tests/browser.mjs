import { unzipSync } from "fflate";
import { readFileSync } from "node:fs";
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
  let inquiry, saved, feedback;
  const image =
    "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
  let originals = false;
  await page.route("**/*", (route) => {
    const req = route.request();
    if (!req.url().startsWith("http://127.0.0.1:5187/")) return route.abort();
    if (!req.url().endsWith("/api/hueman")) return route.continue();
    const b = req.postDataJSON();
    if (b.action === "feedback") feedback = b;
    if (b.action === "preview")
      return route.fulfill({
        json: { photos: [{ thumb_path: "a" }], urls: { a: image } },
      });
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
              {
                slug: "experience",
                title: "The Human Experience",
                body: "Our process",
              },
              { slug: "hetu", title: "Hetu", body: "Hetu's story" },
              { slug: "urav", title: "Urav", body: "Urav's story" },
              { slug: "himanee", title: "Graduation", body: "Himanee" },
            ],
            galleries: [
              {
                title: "Study",
                public_slug: "himanee-graduation-nntigj",
                cover_path: "a",
              },
            ],
            frames: [
              { slug: "himanee-graduation-nntigj", path: "a" },
              { slug: "himanee-graduation-nntigj", path: "b" },
            ],
            slots: [{ starts: start }],
            urls: { a: image, b: image + "#2" },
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
                  allow_downloads: originals,
                },
                photos: [
                  {
                    id: "one",
                    thumb_path: "thumb",
                    ...(originals
                      ? {
                          storage_path: "original.gif",
                          width: 800,
                          height: 1000,
                        }
                      : {}),
                  },
                ],
                urls: {
                  "original.gif": image,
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
    "We photograph the day. You tell the story in your own voice.",
  );
  assert.equal(await page.locator(".bios a").count(), 0);
  assert.equal(await page.getByText("Our own introduction").count(), 0);
  assert.equal(await page.locator("#work a").count(), 1);
  await page.locator("#work .story-caption").waitFor();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByText("Who we are").click();
  await page.getByText("Our own introduction").waitFor();
  await page.getByText("Our process").waitFor();
  assert.equal(await page.locator(".bios a").count(), 2);
  await page.locator(".bios a").first().click();
  await page.getByText("Hetu's story").waitFor();
  await page.goBack();
  assert.equal(await page.locator(".origin").count(), 0);
  await page.locator(".signature").click();
  await page.getByRole("button", { name: "H", exact: true }).click();
  await page.getByText("H is for Hetu.").waitFor();
  await page.getByRole("button", { name: "U", exact: true }).click();
  await page.getByText("U is for Uravi.").waitFor();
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
  assert.equal(await page.locator(".contact-sheet").count(), 0);
  await page.getByRole("button", { name: "Next photograph" }).click();
  await page.locator(".switch").click();
  await page.getByText("Graduation", { exact: true }).click();
  await page.getByText("Himanee", { exact: true }).waitFor();
  await page.locator(".print-view .sc-shot").first().waitFor();
  await page.getByRole("button", { name: "Silver" }).click();
  assert.equal(await page.locator(".print-2 .sc-shot").count(), 1);
  await page.locator(".end").getByText("Pricing").click();
  await page.getByText("Request a quote ↗").click();
  await page.locator(".choices button").first().click();
  await page.locator(".choices").last().locator("button").click();
  await page.fill("[name=name]", "Test");
  await page.fill("[name=email]", "user@example.org");
  await page.fill("[name=message]", "Graduation");
  await page.fill("[name=Phone]", "212 555 0100");
  await page.fill("[name=Vision]", "Golden hour with my family");
  await page.fill("[name=Referral]", "Instagram");
  await page.getByText("Request booking").click();
  await page.getByText(/Request received/).waitFor();
  assert.match(inquiry.message, /212 555 0100/);
  assert.match(inquiry.message, /Golden hour with my family/);
  assert.match(inquiry.message, /Instagram/);
  assert.equal(Date.parse(inquiry.starts), Date.parse(start));
  await page.locator(".mast > a[href='/client']").click();
  const link = page.getByLabel("Private gallery link");
  await link.fill("https://example.org/g/test");
  await page.getByText("Open my gallery").click();
  await page.getByRole("alert").waitFor();
  await link.fill("http://127.0.0.1:5187/g/test");
  await page.getByText("Open my gallery").click();
  await page.fill("[type=password]", "wrong");
  await page.getByText("Enter gallery").click();
  await page.getByText("Incorrect code").waitFor();
  assert.equal(await page.locator(".shot").count(), 0);
  await page.fill("[type=password]", "correct");
  await page.getByText("Enter gallery").click();
  await page.getByText("A letter from Hetu & Uravi").click();
  const download = page.waitForEvent("download");
  await page.getByText("Download letter").click();
  assert.equal((await download).suggestedFilename(), "hueman-letter.png");
  await page.getByText("Leave us a note").click();
  await page.fill("[name=feedback]", "Just for you");
  await page.fill("[name=testimonial]", "Thank you");
  await page.getByText("Send note").click();
  assert.equal(feedback, undefined);
  await page.locator("[name=consent]").check();
  await page.getByText("Send note").click();
  await page.getByText("Thank you. Your note reached us.").waitFor();
  assert.equal(feedback.feedback, "Just for you");
  assert(feedback.consent);
  await page.locator(".client-plan summary").click();
  await page.fill(".client-plan textarea", "At sunset");
  await page.getByText("Pick favorites").click();
  await page.locator(".shot").first().click();
  await page.getByText("Save notes & favorites").click();
  await page.getByText("Saved for this gallery").waitFor();
  assert.deepEqual(saved.favorites, ["one"]);
  assert.equal(saved.notes, "At sunset");
  assert.equal(await page.locator(".dl").count(), 0);
  await page.evaluate(() =>
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined }),
  );
  const zipped = page.waitForEvent("download");
  await page.evaluate(async () => {
    const { archive } = await import("/src/lib/originals.ts");
    await archive(
      [{ storage_path: "one.png" }, { storage_path: "two.jpeg" }],
      {
        "one.png": "data:application/octet-stream;base64,AQID",
        "two.jpeg": "data:application/octet-stream;base64,BAUG",
      },
      () => {},
    );
  });
  const files = unzipSync(readFileSync(await (await zipped).path()));
  assert.deepEqual([...files["hueman-001.png"]], [1, 2, 3]);
  assert.deepEqual([...files["hueman-002.jpeg"]], [4, 5, 6]);
  originals = true;
  await page.reload();
  await page.fill("[type=password]", "correct");
  await page.getByText("Enter gallery").click();
  await page.getByText("Ideas for your post").click();
  await page.getByText("Feed crop").click();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: async () => {
        throw new DOMException("Cancelled", "AbortError");
      },
    });
  });
  await page.getByText("Save original").click();
  await page.getByText("Save or share").click();
  await page.getByText("Sharing cancelled.").waitFor();
  const original = page.waitForEvent("download");
  await page.getByRole("dialog").getByText("Download original").click();
  assert.deepEqual(
    readFileSync(await (await original).path()),
    Buffer.from(image.split(",")[1], "base64"),
  );
  await page.getByText(/Download requested/).waitFor();
  await page.goto("http://127.0.0.1:5187/studio");
  await page.getByLabel("Studio email").waitFor();
  await page.getByRole("button", { name: "Email link", exact: true }).click();
  await page.getByRole("button", { name: "Send sign-in link" }).waitFor();
  await page.getByRole("button", { name: "Password", exact: true }).click();
  await page.getByRole("button", { name: "Show Password" }).click();
  assert.equal(
    await page.locator(".secret-field input").getAttribute("type"),
    "text",
  );
  const row = {
    id: "gallery1",
    private_draft: null,
    quote_usd: null,
    plan: "Published plan",
    title: "Portraits",
    client_name: "Sample",
    slug: "test",
    favorites: [],
    is_public: false,
    allow_downloads: true,
    watermark_enabled: false,
    default_theme: "light",
    default_size: "small",
    code_hash: null,
  };
  await page.route(
    "https://local-test.invalid/rest/v1/galleries**",
    (route) => {
      const req = route.request();
      if (req.method() === "PATCH") {
        const patch = req.postDataJSON();
        if ("access_code" in patch) {
          row.code_hash = patch.access_code ? "fixture" : null;
          delete patch.access_code;
        }
        Object.assign(row, patch);
      }
      return route.fulfill({
        json: req.url().includes("id=eq.") ? row : [row],
      });
    },
  );
  await page.route("https://local-test.invalid/rest/v1/photos**", (route) =>
    route.fulfill({
      json: ["alpha", "renamed", "different"].map((id, i) => ({
        id,
        thumb_path: "thumb-" + id,
        storage_path: id + ".jpg",
        file_size: 3,
        width: i ? 800 : 1500,
        height: 1000,
        original_name: id + ".jpg",
      })),
    }),
  );
  await page.route(
    "https://local-test.invalid/storage/v1/object/**",
    (route) => {
      if (route.request().method() === "POST")
        return route.fulfill({ json: [] });
      return route.fulfill({
        body: route.request().url().includes("different") ? "xyz" : "abc",
      });
    },
  );
  await page.route("https://local-test.invalid/auth/v1/token**", (route) =>
    route.fulfill({
      json: {
        token_type: "bearer",
        access_token: "fixture",
        refresh_token: "fixture",
        expires_in: 3600,
        user: { id: "test", app_metadata: { hueman_role: "photographer" } },
      },
    }),
  );
  const tasks = [];
  let bio;
  await page.route("https://local-test.invalid/rest/v1/studio_seats**", (r) =>
    r.fulfill({ json: [{ person: "hetu" }] }),
  );
  await page.route("https://local-test.invalid/rest/v1/studio_tasks**", (r) => {
    if (r.request().method() === "POST")
      tasks.push({ ...r.request().postDataJSON(), id: "todo", done: false });
    if (r.request().method() === "PATCH")
      Object.assign(tasks[0], r.request().postDataJSON());
    return r.fulfill({ json: tasks });
  });
  await page.route("https://local-test.invalid/rest/v1/pages**", (r) => {
    if (r.request().method() === "POST") bio = r.request().postDataJSON();
    return r.fulfill({ json: bio ? [bio] : [] });
  });
  await page.route(
    "https://local-test.invalid/auth/v1/token**",
    (route) =>
      route.fulfill({
        status: 400,
        json: {
          code: "invalid_credentials",
          message: "Invalid login credentials",
        },
      }),
    { times: 1 },
  );
  await page.getByLabel("Studio email").fill("shared@example.org");
  await page.locator(".secret-field input").fill("invalid-fixture");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByText(/Importing galleries doesn’t transfer logins/).waitFor();
  assert.equal(new URL(page.url()).pathname, "/login");
  await page.getByLabel("Studio email").fill("studio@example.org");
  await page.locator(".secret-field input").fill("local-only-test");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByText("Your galleries").waitFor();
  await page.route(
    "https://local-test.invalid/rest/v1/gallery_feedback**",
    (r) =>
      r.fulfill({
        json: [
          {
            id: "f",
            feedback: "secret note",
            testimonial: "approved quote",
            consent: true,
            published: false,
            galleries: { title: "Portraits" },
          },
        ],
      }),
  );
  await page.route("https://local-test.invalid/rest/v1/slots**", (r) =>
    r.fulfill({ json: [{ starts: start, available: true }] }),
  );
  await page.route("https://local-test.invalid/rest/v1/inquiries**", (r) =>
    r.fulfill({
      json: [
        {
          id: "one",
          name: "Mira",
          email: "demo@example.org",
          message: "Date · 2099-05-12\nVision · Soft evening light",
          status: "Pending",
        },
        {
          id: "two",
          name: "Leah",
          email: "demo2@example.org",
          message: "Time · Any weekend",
          status: "Pending",
        },
        {
          id: "three",
          name: "Aria",
          email: "demo3@example.org",
          message: "Family portraits",
          status: "Pending",
          starts: start,
        },
      ],
    }),
  );
  const menu = () =>
    page.getByRole("button", { name: "Menu", exact: true }).click();
  assert.equal(await page.getByText("Audit", { exact: true }).count(), 0);
  await menu();
  await page.getByRole("button", { name: "Pricing", exact: true }).click();
  await page.locator("textarea[name=body]").fill("Portraits by request");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText("Saved", { exact: true }).waitFor();
  assert.equal(bio.slug, "pricing");
  assert.equal(bio.published, false);
  await menu();
  await page.getByRole("button", { name: /Hetu’s workspace/ }).click();
  await page.locator("textarea[name=body]").fill("A portrait in my own words.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText("Saved", { exact: true }).waitFor();
  assert.equal(bio.slug, "hetu");
  assert.equal(bio.body, "A portrait in my own words.");
  await page.getByLabel("New task").fill("Edit film");
  await page.getByLabel("Task date").fill("2099-05-12");
  await page.getByText("Add task").click();
  await page.getByText("Edit film").waitFor();
  await menu();
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await page.getByText("Leah", { exact: true }).waitFor();
  await page.getByLabel("Jump to date").fill("2099-05-12");
  await page.locator(".request strong").filter({ hasText: "Mira" }).waitFor();
  await page.getByText("Edit film").click();
  await page.getByText("Done", { exact: true }).waitFor();
  assert.equal(tasks[0].done, true);
  await page.locator(".days button").first().click();
  await page.getByText("Aria", { exact: true }).waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await menu();
  await page.getByRole("button", { name: "Feedback", exact: true }).click();
  await page.getByText("secret note").waitFor();
  await page.getByText("Publish testimonial").waitFor();
  await menu();
  await page.getByRole("button", { name: "Galleries", exact: true }).click();
  await page.getByText("Portraits").waitFor();
  await page
    .getByRole("button", { name: "+ New gallery", exact: true })
    .click();
  await page
    .getByLabel("Optional access code", { exact: true })
    .fill("local-only");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("searchbox").fill("absent");
  await page.getByText("No matching galleries.").waitFor();
  await page.getByRole("searchbox").fill("sample");
  assert.equal(
    await page.getByText("Edit", { exact: true }).getAttribute("href"),
    "/manage/gallery1",
  );
  assert.equal(
    await page.getByText("Client view").getAttribute("href"),
    "/g/test",
  );
  await page.getByText("Edit", { exact: true }).click();
  await page.getByText("Check for duplicates").click();
  await page.getByText("Identical originals", { exact: true }).waitFor();
  assert.equal(await page.getByText("Remove copy").count(), 2);
  assert.equal(
    await page
      .locator(".shortlist")
      .getByText(/different.jpg/)
      .count(),
    0,
  );
  await page.locator("input[type=file][multiple]").setInputFiles({
    name: "third.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("abc"),
  });
  await page.getByText(/Skipped 1 identical upload/).waitFor();
  const section = (name) =>
    page.getByRole("link", { name, exact: true }).click();
  await section("Plan & letter");
  await page.getByLabel("Client inquiry").selectOption("one");
  await page.getByText("Add vision to draft").click();
  await page.getByLabel(/Session price/).fill("350");
  await page.getByText("Save privately").click();
  await page.getByText("Private draft and quote saved.").waitFor();
  assert.equal(row.private_draft, "Published plan\n\nSoft evening light");
  assert.equal(row.quote_usd, 350);
  assert.equal(row.plan, "Published plan");
  await section("Details");
  await page.getByLabel("Gallery name").fill("Updated portraits");
  await page.getByLabel("Location", { exact: true }).fill("Hunter College");
  await page.getByLabel("Date", { exact: true }).fill("2026-06-01");
  await page.getByText("Save details").click();
  await page.getByRole("heading", { name: "Updated portraits" }).waitFor();
  assert.equal(row.location, "Hunter College");
  assert.equal(row.shoot_date, "2026-06-01");
  await section("Client access");
  await page.locator(".code-control input").fill("example-only");
  await page.getByText("Set code", { exact: true }).click();
  await page.getByText("Protected by a code", { exact: true }).waitFor();
  assert.equal(await page.locator(".code-control input").inputValue(), "");
  await section("Public edit");
  await page.getByRole("switch", { name: "Show this publicly" }).click();
  await page.getByText("Public link", { exact: true }).waitFor();
  assert.equal(row.is_public, true);
  assert.equal(await page.locator(".edit-nav a").count(), 6);
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Mobile downloads, cancellation, duplicate review, recommendations, navigation, inquiry and access checks passed",
  );
} finally {
  await browser.close();
  await server.close();
}
