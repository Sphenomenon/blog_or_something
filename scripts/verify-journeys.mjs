import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "./serve-static.mjs";

const scenes = {
  jiangxi: ["arrival", "lights"],
  anhui: ["north", "return"],
  minzhe: ["harbor", "workbench"]
};
const server = await preview();
const origin = server.resolvedUrls.local[0];
const errors = [];
let browser;
try {
  browser = await chromium.launch();
  for (const [width, reducedMotion] of [[1440, "no-preference"], [390, "no-preference"], [1024, "reduce"], [320, "reduce"]]) {
    const page = await browser.newPage({ viewport: { width, height: 840 }, reducedMotion });
    page.setDefaultTimeout(5000);
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => route.request().url().startsWith(origin) ? route.continue() : route.fulfill({ body: "" }));

    for (const [slug, assets] of Object.entries(scenes)) {
      await page.goto(origin + "posts/" + slug);
      await page.locator(".province-bookmark").waitFor();
      const turn = page.locator("[data-journey-turn]");
      assert.equal(await turn.count(), 1);
      assert.equal(await page.locator("[data-journey-ending]").count(), 1);
      const loaded = await page.evaluate(() => performance.getEntriesByType("resource")
        .filter(({ name }) => name.includes("/journeys/")).map(({ name }) => new URL(name).pathname));
      assert.deepEqual(loaded.sort(), assets.map((name) => `/images/journeys/${name}.webp`).sort());
      const mobile = width <= 820;
      const style = await turn.evaluate((node) => getComputedStyle(node, "::before").backgroundImage);
      if (mobile) assert.ok(style.includes(assets[1]), "The second illustration precedes its passage");

      if (slug === "anhui") {
        await page.locator("[data-journey-station]").evaluate((node) => node.scrollIntoView({ block: "center" }));
        if (reducedMotion !== "reduce") {
          await page.waitForFunction(() => {
            const dash = document.querySelector(".journey-stops line").computedStyleMap().get("stroke-dashoffset").to("px").value;
            return dash > 0 && dash < 1;
          });
        }
      }

      await turn.evaluate((node) => node.scrollIntoView({ block: "center" }));
      await page.waitForFunction((reduced) => {
        const opacity = +document.querySelector(".journey-backdrop").style.getPropertyValue("--dissolve");
        return reduced ? opacity === 1 : opacity > 0 && opacity < 1;
      }, reducedMotion === "reduce");
      if (slug === "anhui") {
        assert.equal(await page.locator(".province-bookmark small span").last().evaluate((el) => getComputedStyle(el).opacity), "1");
      }

      await turn.evaluate((node) => node.scrollIntoView());
      await page.waitForFunction(() => document.querySelector(".journey-backdrop").style.getPropertyValue("--dissolve") === "1");
      const fits = await page.evaluate(() => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        const prose = box("article.prose > p");
        return document.documentElement.scrollWidth <= innerWidth + 1 &&
          box(".province-bookmark").right < prose.left &&
          Math.min(box(".music-mini-player").left, box(".back-to-top").left) > prose.right;
      });
      assert.ok(fits, `${slug} at ${width}px: both margins must leave the text readable`);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForFunction(() => document.querySelector(".journey-backdrop").style.getPropertyValue("--dissolve") === "0");
    }
    await page.goto(origin + "posts/footprints");
    assert.equal(await page.locator(".journey-backdrop").count(), 0);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("PASS travel essays: six illustrations, passage changes in both directions, city route, clear margins and reduced motion");
} finally {
  await browser?.close();
  await server.close();
}
