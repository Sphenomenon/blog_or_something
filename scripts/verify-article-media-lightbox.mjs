import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import { createMediaServer } from "./media-server.mjs";


const PROJECT_ROOT = fileURLToPath(new URL("../", import.meta.url));
const FIXTURE_ROOT = path.join(PROJECT_ROOT, "scripts/fixtures/article-images");
const EVIDENCE_ROOT = path.join(PROJECT_ROOT, ".sisyphus/evidence/article-media/browser");
const STANDALONE_REPORT_PATH = path.join(EVIDENCE_ROOT, "lightbox-standalone.json");
const GALLERY_REPORT_PATH = path.join(EVIDENCE_ROOT, "lightbox-gallery.json");
const REMOTE_URL = "https://article-media.invalid/intercepted/lightbox-remote.jpg";
const VIEWPORTS = [
  { width: 1440, height: 900, screenshot: "lightbox-open-desktop.png" },
  { width: 375, height: 812, screenshot: "lightbox-open-mobile.png" }
];


async function getState(page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('[data-testid="article-media-dialog"]');
    const image = document.querySelector('[data-testid="article-media-dialog-image"]');
    const active = document.activeElement;
    const iframe = document.querySelector('[data-testid="music-easter-egg-player"]');
    return {
      bodyStyle: document.body.getAttribute("style"),
      dialogOpen: dialog?.open === true,
      dialogLabelledBy: dialog?.getAttribute("aria-labelledby") ?? null,
      dialogTransitionDuration: dialog ? getComputedStyle(dialog).transitionDuration : null,
      imageAlt: image?.getAttribute("alt") ?? null,
      imageSrc: image?.getAttribute("src") ?? null,
      imageCurrentSrc: image?.currentSrc ?? null,
      imageComplete: image?.complete ?? false,
      imageNaturalWidth: image?.naturalWidth ?? 0,
      imageNaturalHeight: image?.naturalHeight ?? 0,
      imageMediaOrder: image?.dataset.mediaOrder ?? null,
      imageFullSource: image?.dataset.mediaFullSource ?? null,
      imageGalleryIndex: image?.dataset.galleryIndex ?? null,
      caption: dialog?.querySelector("figcaption")?.textContent ?? null,
      status: document.querySelector('[data-testid="article-media-dialog-status"]')?.textContent?.trim() ?? null,
      activeTestId: active?.getAttribute?.("data-testid") ?? null,
      focusInside: dialog?.contains(active) ?? false,
      navigationCount: dialog?.querySelectorAll('[data-testid="article-media-dialog-previous"], [data-testid="article-media-dialog-next"]').length ?? 0,
      iframeCount: document.querySelectorAll('[data-testid="music-easter-egg-player"]').length,
      iframeSrc: iframe?.src ?? null,
      route: document.querySelector('[data-testid="other-route"]') ? "other" : "article"
    };
  });
}

async function waitForActiveImage(page, expected) {
  const expectedUrl = new URL(expected.fullSource, page.url()).href;
  await page.waitForFunction(({ fullSource, mediaOrder, galleryIndex }) => {
    const image = document.querySelector('[data-testid="article-media-dialog-image"]');
    return image?.dataset.mediaFullSource === fullSource &&
      image.dataset.mediaOrder === String(mediaOrder) &&
      (galleryIndex === undefined || image.dataset.galleryIndex === String(galleryIndex)) &&
      image.complete && image.naturalWidth > 0 && image.naturalHeight > 0 &&
      image.currentSrc === new URL(fullSource, window.location.href).href;
  }, expected);
  const loaded = await getState(page);
  assert.equal(loaded.imageFullSource, expected.fullSource);
  assert.equal(loaded.imageMediaOrder, String(expected.mediaOrder));
  if (expected.galleryIndex !== undefined) assert.equal(loaded.imageGalleryIndex, String(expected.galleryIndex));
  assert.equal(loaded.imageCurrentSrc, expectedUrl);
  assert.equal(loaded.imageComplete, true);
  assert.ok(loaded.imageNaturalWidth > 0);
  assert.ok(loaded.imageNaturalHeight > 0);
  return loaded;
}

async function assertFocusTrap(page) {
  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press("Tab");
    assert.equal(await page.locator('[data-testid="article-media-dialog"]').evaluate((dialog) => dialog.contains(document.activeElement)), true, "Tab escaped dialog");
  }
  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.locator('[data-testid="article-media-dialog"]').evaluate((dialog) => dialog.contains(document.activeElement)), true, "Shift+Tab escaped dialog");
  }
}

async function runScenario(browser, baseUrl, viewport, reducedMotion) {
  const context = await browser.newContext({ viewport, reducedMotion });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  const requests = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) consoleErrors.push(message.text());
  });
  page.on("request", (request) => requests.push(request.url()));
  await page.route(REMOTE_URL, async (route) => {
    const body = await readFile(path.join(FIXTURE_ROOT, "assets/landscape-large.jpg"));
    await route.fulfill({ status: 200, contentType: "image/jpeg", body });
  });
  await page.route(/music\.163\.com/, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>music fixture</title>" }));

  await page.goto(`${baseUrl}/lightbox`, { waitUntil: "networkidle" });
  assert.equal(await page.getByTestId("music-easter-egg-player").count(), 0);
  await page.getByTestId("music-easter-egg-toggle").click();
  await page.getByTestId("music-easter-egg-player").waitFor({ state: "attached" });
  await page.getByTestId("music-easter-egg-toggle").click();
  const opener = page.getByTestId("article-media-opener-1");
  await opener.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 640));
  await page.waitForTimeout(50);
  const before = await page.evaluate(() => ({
    bodyStyle: document.body.getAttribute("style"),
    scrollX: window.scrollX,
    scrollY: window.scrollY,
    fullSource: document.querySelector('[data-testid="article-media-opener-1"]').dataset.mediaFullSource,
    enlargedCount: document.querySelectorAll('[data-testid="article-media-dialog-image"]').length
  }));
  assert.equal(before.enlargedCount, 0, "Enlarged image must not exist before open");
  assert.equal(requests.includes(new URL(before.fullSource, baseUrl).href), false, "Full source requested before open");
  const musicBefore = await getState(page);

  await opener.focus();
  await page.keyboard.press("Enter");
  await page.getByTestId("article-media-dialog").waitFor({ state: "visible" });
  let state = await waitForActiveImage(page, { fullSource: before.fullSource, mediaOrder: 1 });
  assert.equal(state.dialogOpen, true);
  assert.equal(state.dialogLabelledBy, "article-lightbox-title");
  assert.equal(state.activeTestId, "article-media-dialog-close");
  assert.equal(state.imageAlt, "Standalone exact alternative");
  assert.equal(state.caption, "Standalone authored caption");
  assert.equal(state.navigationCount, 0);
  assert.equal(requests.includes(new URL(before.fullSource, baseUrl).href), true, "Full source not requested after open");
  assert.equal(state.iframeCount, musicBefore.iframeCount);
  assert.equal(state.iframeSrc, musicBefore.iframeSrc);
  if (reducedMotion === "reduce") assert.equal(state.dialogTransitionDuration, "0s");
  await assertFocusTrap(page);

  await page.getByTestId("article-media-dialog-image").click({ position: { x: 10, y: 10 } });
  assert.equal((await getState(page)).dialogOpen, true, "Image click closed dialog");
  const dialogBox = await page.getByTestId("article-media-dialog").boundingBox();
  assert.ok(dialogBox);
  await page.mouse.click(Math.max(1, dialogBox.x - 4), Math.max(1, dialogBox.y - 4));
  assert.equal((await getState(page)).dialogOpen, false, "Backdrop click did not close dialog");
  assert.equal(await opener.evaluate((element) => document.activeElement === element), true, "Backdrop close did not restore opener focus");
  let restored = await page.evaluate(() => ({ bodyStyle: document.body.getAttribute("style"), scrollX: window.scrollX, scrollY: window.scrollY }));
  assert.deepEqual(restored, { bodyStyle: before.bodyStyle, scrollX: before.scrollX, scrollY: before.scrollY });

  await opener.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  assert.equal((await getState(page)).dialogOpen, false, "Escape did not close dialog");
  assert.equal(await opener.evaluate((element) => document.activeElement === element), true, "Escape did not restore opener focus");

  const remoteOpener = page.getByTestId("article-media-opener-2");
  await remoteOpener.scrollIntoViewIfNeeded();
  await remoteOpener.focus();
  await page.keyboard.press("Enter");
  state = await waitForActiveImage(page, { fullSource: REMOTE_URL, mediaOrder: 2 });
  assert.equal(state.imageSrc, REMOTE_URL);
  assert.equal(state.imageAlt, "Remote exact alternative");
  assert.equal(state.caption, null);
  assert.equal(state.navigationCount, 0);
  await page.getByTestId("article-media-dialog-close").click();
  assert.equal((await getState(page)).dialogOpen, false, "Close button did not close dialog");
  assert.equal(await remoteOpener.evaluate((element) => document.activeElement === element), true, "Close button did not restore remote opener focus");

  await page.getByTestId("article-media-opener-3").scrollIntoViewIfNeeded();
  const galleryBefore = await page.evaluate(() => ({
    bodyStyle: document.body.getAttribute("style"),
    scrollX: window.scrollX,
    scrollY: window.scrollY
  }));
  const gallerySources = await page.evaluate(() => Array.from(document.querySelectorAll('[data-gallery-id="article-gallery-1"][data-testid^="article-media-opener-"]')).map((opener) => ({
    fullSource: opener.dataset.mediaFullSource,
    mediaOrder: Number(opener.dataset.mediaOrder),
    galleryIndex: Number(opener.dataset.galleryIndex)
  })));
  assert.equal(gallerySources.length, 3);
  await page.getByTestId("article-media-opener-3").click();
  state = await waitForActiveImage(page, gallerySources[0]);
  assert.equal(state.status, "1 / 3");
  assert.equal(state.imageAlt, "Gallery alpha alternative");
  const next = page.getByTestId("article-media-dialog-next");
  await next.focus();
  await next.click();
  state = await waitForActiveImage(page, gallerySources[1]);
  assert.equal(state.status, "2 / 3");
  assert.equal(state.imageAlt, "Gallery rotated alternative");
  assert.equal(state.caption, null);
  assert.equal(state.activeTestId, "article-media-dialog-next");
  await page.keyboard.press("ArrowLeft");
  state = await waitForActiveImage(page, gallerySources[0]);
  assert.equal(state.status, "1 / 3");
  assert.equal(state.activeTestId, "article-media-dialog-next");
  const previous = page.getByTestId("article-media-dialog-previous");
  await previous.focus();
  await previous.click();
  state = await waitForActiveImage(page, gallerySources[2]);
  assert.equal(state.status, "3 / 3");
  assert.equal(state.imageAlt, "Gallery portrait alternative");
  assert.equal(state.caption, "Gallery portrait caption");
  assert.equal(state.activeTestId, "article-media-dialog-previous");
  assert.ok(state.imageNaturalHeight > state.imageNaturalWidth, "Image 3 must decode as the portrait fixture");
  assert.ok(Math.abs((state.imageNaturalWidth / state.imageNaturalHeight) - (2 / 3)) < 0.02, "Portrait fixture must keep its 2:3 natural ratio");
  assert.equal(state.iframeCount, musicBefore.iframeCount);
  assert.equal(state.iframeSrc, musicBefore.iframeSrc);

  if (reducedMotion === "no-preference") {
    await page.screenshot({ path: path.join(EVIDENCE_ROOT, viewport.screenshot) });
  }

  const openBodyStyle = state.bodyStyle;
  await page.getByTestId("route-toggle").evaluate((button) => button.click());
  await page.getByTestId("other-route").waitFor();
  state = await getState(page);
  assert.equal(state.route, "other");
  assert.equal(state.dialogOpen, false);
  assert.notEqual(openBodyStyle, before.bodyStyle);
  restored = await page.evaluate(() => ({ bodyStyle: document.body.getAttribute("style"), scrollX: window.scrollX, scrollY: window.scrollY }));
  assert.deepEqual(restored, galleryBefore);
  assert.equal(state.iframeCount, musicBefore.iframeCount);
  assert.equal(state.iframeSrc, musicBefore.iframeSrc);
  await page.keyboard.press("ArrowRight");
  assert.equal((await getState(page)).route, "other", "Stale lightbox key listener acted after unmount");

  assert.deepEqual(pageErrors, []);
  assert.deepEqual(consoleErrors, []);
  await context.close();
  return { viewport, reducedMotion, before, final: state, requestCount: requests.length };
}

let server;
let browser;

try {
  await mkdir(EVIDENCE_ROOT, { recursive: true });
  server = await createMediaServer();
  await server.listen();
  const address = server.httpServer.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  browser = await chromium.launch({ headless: true });
  const results = [];
  for (const viewport of VIEWPORTS) {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      results.push(await runScenario(browser, baseUrl, viewport, reducedMotion));
    }
  }
  const report = { command: "npm run verify:article-media-lightbox", passed: true, results };
  await writeFile(STANDALONE_REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(GALLERY_REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);
  console.log("PASS article media lightbox verification (desktop/mobile, normal + reduced motion)");
} finally {
  await browser?.close();
  await server?.close();
}
