import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "./serve-static.mjs";
import { posts } from "../src/data/posts.js";

const travel = posts.filter((post) => post.section === "travel");
const server = await preview();
const origin = server.resolvedUrls.local[0];
const errors = [];
let browser;

async function checkFlight(page, province, from, to, reduced) {
  const flight = await page.evaluate(async (name) => {
    const transition = document.activeViewTransition;
    if (!transition) return null;
    await transition.ready;
    const pseudo = `::view-transition-group(province-${name})`;
    const movement = document.getAnimations().find((item) => item.effect.pseudoElement === pseudo);
    if (!movement) return null;
    const [first, last] = movement.effect.getKeyframes();
    const position = (transform) => {
      const matrix = new DOMMatrix(transform);
      return { x: matrix.e, y: matrix.f };
    };
    movement.pause();
    movement.currentTime = movement.effect.getTiming().duration * 0.4;
    await new Promise(requestAnimationFrame);
    const middle = position(getComputedStyle(document.documentElement, pseudo).transform);
    movement.play();
    await transition.finished;
    return { first: position(first.transform), middle, last: position(last.transform) };
  }, province);
  if (reduced) return assert.equal(flight, null, "Reduced motion suppresses province travel");
  assert.ok(flight, `${province} needs a shared transition`);
  for (const axis of ["x", "y"]) {
    assert.ok(Math.abs(flight.first[axis] - from[axis]) < 2, `${province} starts on the source outline`);
    assert.ok(Math.abs(flight.last[axis] - to[axis]) < 2, `${province} ends on the target outline`);
  }
  const fraction = (flight.middle.x - from.x) / (to.x - from.x);
  assert.ok(fraction > 0.05 && fraction < 0.95, "The outline crosses the page in both directions");
}

try {
  browser = await chromium.launch();
  for (const width of [1440, 390]) {
    for (const reduced of [false, true]) {
      const page = await browser.newPage({
        viewport: { width, height: 900 }, hasTouch: width === 390, reducedMotion: reduced ? "reduce" : "no-preference"
      });
      page.setDefaultTimeout(6000);
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route("**/*", (route) => route.request().url().startsWith(origin) ? route.continue() : route.fulfill({ body: "" }));
      await page.goto(origin + "sections/travel");
      const map = page.locator(".travel-map");
      const region = (name) => map.locator(`path[data-province="${name}"]`);
      const shape = (name) => map.locator(`.province-shape:has([data-province="${name}"])`);
      const stories = page.locator(".travel-entries a");
      const links = () => stories.evaluateAll((nodes) => nodes.map((node) => node.pathname));
      const bookmark = page.locator(".province-bookmark");
      const parked = bookmark.locator(".province-shape");
      await map.waitFor();
      assert.equal(await map.locator("path").count(), 34);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(await links(), travel.map((post) => `/posts/${post.slug}`));
      if (width === 1440) {
        await region("福建").hover();
        await page.locator(".travel-readout").filter({ hasText: "福建" }).waitFor();
        assert.equal(await stories.count(), travel.length);
        await region("福建").click();
      } else {
        await region("福建").tap();
      }
      for (const name of ["福建", "浙江", "安徽", "江西"]) {
        if (name !== "福建") await page.locator(".travel-index button").filter({ hasText: name }).click();
        const expected = travel.filter((post) => post.provinces.includes(name)).map((post) => `/posts/${post.slug}`);
        assert.deepEqual(await links(), expected);
        assert.equal(await region(name).getAttribute("aria-pressed"), "true");
        assert.equal(new URL(page.url()).searchParams.get("province"), name);
      }
      await region("四川").press("Enter");
      await page.locator(".section-empty-state").waitFor();
      assert.deepEqual(await links(), ["/posts/footprints"]);
      await region("福建").press("Space");
      const start = await shape("福建").boundingBox();
      const outline = await region("福建").getAttribute("d");
      await stories.first().click();
      await page.locator('article[data-post-slug="minzhe"]').waitFor();
      await bookmark.waitFor();
      const end = await parked.boundingBox();
      await checkFlight(page, "福建", start, end, reduced);
      assert.equal(await parked.locator("path").getAttribute("d"), outline);
      const text = await page.locator("article.prose > p").first().boundingBox();
      assert.ok(end.x + end.width < text.x && end.y > 900 * 0.6, "Bottom left outside the prose");
      await page.evaluate(() => window.scrollBy(0, 450));
      assert.deepEqual(await parked.boundingBox(), end, "Fixed while reading");
      await bookmark.click();
      await map.waitFor();
      await checkFlight(page, "福建", end, await shape("福建").boundingBox(), reduced);
      await map.locator('[data-province="福建"][aria-pressed="true"]').waitFor();
      await region("浙江").press("Enter");
      await stories.first().click();
      await bookmark.locator('[data-province="浙江"]').waitFor();
      assert.equal(await parked.count(), 1);
      await page.evaluate(() => document.activeViewTransition?.finished);
      await page.goBack();
      await map.locator('[data-province="浙江"][aria-pressed="true"]').waitFor();
      await page.evaluate(() => document.activeViewTransition?.finished);
      await page.getByRole("button", { name: "全部", exact: true }).click();
      assert.equal(new URL(page.url()).searchParams.has("province"), false);
      assert.deepEqual(await links(), travel.map((post) => `/posts/${post.slug}`));
      await page.goto(origin + "posts/minzhe");
      await bookmark.waitFor();
      assert.equal(await parked.count(), 2, "Direct multi-province link keeps both outlines");
      await page.goto(origin + "posts/footprints");
      await page.locator("article.prose").waitFor();
      assert.equal(await bookmark.count(), 0, "The full index has no single province");
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
  console.log("PASS travel map: pointer, touch, keyboard, region filters, deep links, two-way motion, fixed margins and reduced motion");
} finally {
  await browser?.close();
  await server.close();
}
