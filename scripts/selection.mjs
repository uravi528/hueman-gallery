// Vercel review builds only. Discover the current public selection without
// copying files or recording storage paths in the repository.
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import binary from "@sparticuz/chromium";
const output = "selection.json";
writeFileSync(output, "[]");
if (process.env.VERCEL_ENV === "preview") {
  let browser;
  try {
    browser = await chromium.launch({
      args: binary.args,
      executablePath: await binary.executablePath(),
    });
    const page = await browser.newPage();
    await page.route("**/*", (route) =>
      ["image", "media", "font"].includes(route.request().resourceType())
        ? route.abort()
        : route.continue(),
    );
    await page.goto(
      "https://hueman-gallery.vercel.app/p/himanee-graduation-nntigj",
      { waitUntil: "domcontentloaded" },
    );
    await page.waitForSelector(".sc-shot img", {
      state: "attached",
      timeout: 15000,
    });
    const images = await page
      .locator(".sc-shot img:not(.wm)")
      .evaluateAll((ls) => ls.map((l) => l.src));
    const cover = await page
      .locator(".sc-cover")
      .first()
      .getAttribute("src", { timeout: 2000 });
    if (
      (await page.locator(".wm").count()) ||
      !images.every((u) =>
        /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/photos\/[a-f0-9-]+\/thumb-[a-f0-9-]+\.jpg$/.test(
          u,
        ),
      )
    )
      throw Error("Expected public thumbnails only");
    writeFileSync(
      output,
      JSON.stringify([images.includes(cover) ? cover : images[0], ...images]),
    );
    console.log("Public graduation photographs available:", images.length);
  } catch (e) {
    console.warn("Skipping legacy selection:", e.message.split("\n")[0]);
  } finally {
    await browser?.close();
  }
}
