import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import { createServer } from "./serve-static.mjs";

import { decorativeAccents } from "../src/data/decorative-accents.js";

const execFileAsync = promisify(execFile);
const PROJECT_ROOT = fileURLToPath(new URL("../", import.meta.url));
const SCRIPT_PATH = fileURLToPath(import.meta.url);
const EVIDENCE_ROOT = path.join(PROJECT_ROOT, ".sisyphus/evidence");
const SUMMARY_PATH = path.join(EVIDENCE_ROOT, "task-8-decorative-accents.json");
const ERROR_PATH = path.join(EVIDENCE_ROOT, "task-8-decorative-accents-error.txt");
const SCREENSHOT_PREFIX = "task-8-decorative-accent-";
const ATTRIBUTION_PATH = path.join(PROJECT_ROOT, "public/third-party/scp-ambrose-dusk/attribution.json");
const COMMAND = "npm run verify:decorative-accents";
const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1024, height: 900 },
  { width: 1440, height: 1000 }
];
const SCREENSHOT_WIDTH_LABELS = new Map([[375, "mobile"], [1440, "desktop"]]);
const BLOCKED_THIRD_PARTY_HOSTS = new Set([
  "identity.netlify.com",
  "events.vercount.one",
  "music.163.com",
  "fonts.loli.net",
  "gstatic.loli.net",
  "webapi.amap.com",
  "cachetide.top",
  "giscus.app"
]);
const EXCLUSION_SELECTORS = [
  ".site-header",
  ".music-easter-egg",
  ".music-mini-player",
  ".back-to-top",
  "article.prose",
  ".article-media",
  "[data-testid='article-media-dialog']",
  ".rail-left",
  ".rail-right",
  "[data-testid^='toc-']",
  ".archive-card",
  ".food-map-spot-card",
  ".food-map-detail",
  ".food-map-map-shell"
];
const NEGATIVE_CASES = ["wrong-url", "duplicate-accent", "source-png"];

function assertNonEmptyString(value, message) {
  assert.equal(typeof value, "string", message);
  assert.ok(value.trim().length > 0, message);
}

function assertRegistryAndAttribution(attribution) {
  assert.equal(decorativeAccents.length, 10, "decorative registry must contain ten records");
  assert.equal(new Set(decorativeAccents.map((record) => record.id)).size, decorativeAccents.length, "decorative registry IDs must be unique");
  assert.equal(new Set(decorativeAccents.map((record) => record.surface)).size, decorativeAccents.length, "decorative registry surfaces must be unique");
  assert.equal(new Set(decorativeAccents.map((record) => record.publicUrl)).size, decorativeAccents.length, "decorative registry URLs must be unique");
  assert.ok(attribution.sourceWork && typeof attribution.sourceWork === "object", "attribution sourceWork must be an object");
  assert.ok(Array.isArray(attribution.assets), "attribution assets must be an array");
  assert.equal(attribution.assets.length, 24, "attribution must preserve all 24 original asset records");
  assert.ok(Array.isArray(attribution.derivatives), "attribution derivatives must be an array");
  assert.equal(attribution.derivatives.length, decorativeAccents.length, "attribution derivative count must match registry");

  const sourceWork = attribution.sourceWork;
  assertNonEmptyString(sourceWork.title, "attribution sourceWork title must be nonempty");
  assert.ok(Array.isArray(sourceWork.authors) && sourceWork.authors.length > 0, "attribution sourceWork authors must be a nonempty array");
  for (const author of sourceWork.authors) assertNonEmptyString(author, "attribution sourceWork authors must be nonempty strings");
  assertNonEmptyString(sourceWork.url, "attribution sourceWork URL must be nonempty");
  assertNonEmptyString(sourceWork.license, "attribution sourceWork license must be nonempty");
  assertNonEmptyString(sourceWork.licenseUrl, "attribution sourceWork license URL must be nonempty");
  assertNonEmptyString(sourceWork.notice, "attribution sourceWork notice must be nonempty");

  for (const asset of attribution.assets) {
    assertNonEmptyString(asset.filename, "attribution original filename must be nonempty");
    assert.equal(asset.modified, false, `${asset.filename}: original asset modified must remain false`);
  }
  const excludedGif = attribution.assets.find((asset) => asset.filename === "hero-city-glitch.gif");
  assert.ok(excludedGif, "hero-city-glitch.gif: original asset record missing");
  assert.deepEqual(excludedGif.usedOn, [], "hero-city-glitch.gif: excluded asset must not claim any usage");

  const registryById = new Map(decorativeAccents.map((record) => [record.id, record]));
  const derivativesById = new Map(attribution.derivatives.map((record) => [record.accentId, record]));
  assert.equal(derivativesById.size, attribution.derivatives.length, "attribution derivative IDs must be unique");

  for (const record of decorativeAccents) {
    const matchingAssets = attribution.assets.filter((asset) => asset.filename === record.sourceFilename);
    assert.equal(matchingAssets.length, 1, `${record.id}: expected exactly one original asset for ${record.sourceFilename}`);
    const sourceAsset = matchingAssets[0];
    const derivative = derivativesById.get(record.id);
    assert.ok(derivative, `${record.id}: attribution derivative missing`);
    assert.equal(derivative.sourceFilename, record.sourceFilename, `${record.id}: attribution source mismatch`);
    assert.equal(derivative.outputPath, record.publicUrl, `${record.id}: attribution output mismatch`);
    assertNonEmptyString(derivative.usageLocation, `${record.id}: attribution usage location must be nonempty`);
    assert.ok(Array.isArray(sourceAsset.usedOn) && sourceAsset.usedOn.includes(derivative.usageLocation), `${record.id}: usage location must match the original asset ledger`);
    assert.deepEqual(derivative.conversion, {
      format: "WebP",
      quality: 80,
      effort: 6,
      width: 1920,
      withoutEnlargement: true,
      autoOrientation: true
    }, `${record.id}: attribution conversion metadata mismatch`);
    assert.deepEqual(derivative.sourceDimensions, { width: 2000, height: 500 }, `${record.id}: attribution source dimensions mismatch`);
    assert.deepEqual(derivative.outputDimensions, { width: 1920, height: 480 }, `${record.id}: attribution output dimensions mismatch`);
    assert.deepEqual(derivative.presentation, {
      cssCrop: true,
      cssCover: true,
      focalPosition: record.backgroundPosition,
      originalRasterModified: false
    }, `${record.id}: attribution presentation metadata mismatch or contains unsupported darkening metadata`);
    assert.equal(derivative.sourceWorkTitle, sourceWork.title, `${record.id}: source-work title mismatch`);
    assert.deepEqual(derivative.sourceWorkAuthors, sourceWork.authors, `${record.id}: source-work authors mismatch`);
    assert.equal(derivative.sourceWorkUrl, sourceWork.url, `${record.id}: source-work URL mismatch`);
    assert.equal(derivative.license, sourceWork.license, `${record.id}: license mismatch`);
    assert.equal(derivative.licenseUrl, sourceWork.licenseUrl, `${record.id}: license URL mismatch`);
    assert.equal(derivative.originalRasterAuthorCaveat, sourceAsset.author, `${record.id}: raster-author caveat mismatch`);
    assert.equal(derivative.directSourceUrl, sourceAsset.sourceUrl, `${record.id}: direct source URL mismatch`);
    assert.equal(derivative.attributionNotice, sourceWork.notice, `${record.id}: attribution notice mismatch`);
    assert.equal(sourceAsset.sourcePage, sourceWork.url, `${record.id}: original source page mismatch`);
    assert.equal(sourceAsset.license, sourceWork.license, `${record.id}: original asset license mismatch`);
    assertNonEmptyString(derivative.originalRasterAuthorCaveat, `${record.id}: raster-author caveat must be nonempty`);
    assertNonEmptyString(derivative.directSourceUrl, `${record.id}: direct source URL must be nonempty`);
    assertNonEmptyString(derivative.attributionNotice, `${record.id}: attribution notice must be nonempty`);
  }

  for (const derivative of attribution.derivatives) {
    const registryRecord = registryById.get(derivative.accentId);
    assert.ok(registryRecord, `${derivative.accentId}: attribution contains an unregistered derivative`);
    assert.equal(derivative.outputPath, registryRecord.publicUrl, `${derivative.accentId}: reverse output mismatch`);
  }
}

function assertNegativeContract(probe) {
  assert.equal(probe.accents.length, 1, `${probe.surface}: expected exactly one decorative accent, found ${probe.accents.length}`);
  assert.equal(probe.accents[0].id, probe.expected.id, `${probe.surface}: expected accent ${probe.expected.id}, found ${probe.accents[0].id}`);
  assert.equal(probe.accents[0].url, probe.expected.url, `${probe.surface}: wrong decorative accent URL ${probe.accents[0].url}`);
  const sourceRequest = probe.imageRequests.find((url) => probe.sourceFilenames.some((filename) => new URL(url, "http://verification.invalid").pathname.endsWith(`/${filename}`)));
  assert.equal(sourceRequest, undefined, `${probe.surface}: source PNG request detected ${sourceRequest}`);
}

async function runNegativeChild(caseName) {
  const record = decorativeAccents[0];
  const baseProbe = {
    surface: record.surface,
    expected: { id: record.id, url: record.publicUrl },
    accents: [{ id: record.id, url: record.publicUrl }],
    imageRequests: [record.publicUrl],
    sourceFilenames: decorativeAccents.map((item) => item.sourceFilename)
  };

  if (caseName === "wrong-url") baseProbe.accents[0].url = decorativeAccents[1].publicUrl;
  if (caseName === "duplicate-accent") baseProbe.accents.push({ id: decorativeAccents[1].id, url: decorativeAccents[1].publicUrl });
  if (caseName === "source-png") baseProbe.imageRequests.push(`/third-party/scp-ambrose-dusk/${record.sourceFilename}`);
  assertNegativeContract(baseProbe);
}

async function runNegativeContracts() {
  const lines = [];
  for (const caseName of NEGATIVE_CASES) {
    try {
      await execFileAsync(process.execPath, [SCRIPT_PATH], {
        cwd: PROJECT_ROOT,
        env: { ...process.env, DECORATIVE_ACCENTS_NEGATIVE_CASE: caseName }
      });
      assert.fail(`${caseName}: negative contract unexpectedly passed`);
    } catch (error) {
      assert.notEqual(error.code, 0, `${caseName}: negative child must exit nonzero`);
      const output = `${error.stdout ?? ""}${error.stderr ?? ""}`.trim();
      const expectedFragment = caseName === "wrong-url"
        ? "wrong decorative accent URL"
        : caseName === "duplicate-accent"
          ? "expected exactly one decorative accent"
          : "source PNG request detected";
      assert.match(output, new RegExp(expectedFragment), `${caseName}: failure diagnostic did not identify the violated contract`);
      lines.push(`[PASS] ${caseName}\n${output}`);
    }
  }
  await writeFile(ERROR_PATH, `${lines.join("\n\n")}\n`, "utf8");
  return lines;
}

async function cleanScreenshotEvidence() {
  await mkdir(EVIDENCE_ROOT, { recursive: true });
  const entries = await readdir(EVIDENCE_ROOT);
  await Promise.all(entries
    .filter((name) => name.startsWith(SCREENSHOT_PREFIX) && name.endsWith(".png"))
    .map((name) => rm(path.join(EVIDENCE_ROOT, name))));
}

async function startServer() {
  const previousAmapKey = process.env.VITE_AMAP_KEY;
  delete process.env.VITE_AMAP_KEY;
  const server = await createServer({
    root: PROJECT_ROOT,
    mode: "verification",
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0, strictPort: false }
  });
  await server.listen();
  const address = server.httpServer?.address();
  assert.ok(address && typeof address === "object", "Static verification server did not expose an address");
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    posts: (await server.ssrLoadModule("/src/data/posts.js")).posts,
    close: async () => {
      if (previousAmapKey === undefined) delete process.env.VITE_AMAP_KEY;
      else process.env.VITE_AMAP_KEY = previousAmapKey;
      await server.close();
    }
  };
}

function createSignals() {
  return {
    consoleErrors: [],
    consoleWarnings: [],
    ignoredReducedMotionWarnings: [],
    pageErrors: [],
    abortedOnClose: [],
    successfulHeadProbes: [],
    canceledHeadProbes: [],
    failedRequests: [],
    requests: [],
    imageResponses: []
  };
}

async function createContext(browser, baseUrl, viewport, reducedMotion = "no-preference") {
  const context = await browser.newContext({ viewport, reducedMotion, serviceWorkers: "block" });
  const signals = createSignals();
  const localOrigin = new URL(baseUrl).origin;

  await context.addInitScript(() => {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const requestUrl = new URL(typeof input === "string" ? input : input.url, location.href);
      if (requestUrl.pathname === "/food-map/sources.json") {
        return Promise.resolve(new Response("[]", { status: 200, headers: { "content-type": "application/json" } }));
      }
      return nativeFetch(input, init);
    };
  });

  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    signals.requests.push({ url: request.url(), resourceType: request.resourceType() });

    if (url.origin === localOrigin || url.protocol === "data:" || url.protocol === "blob:") {
      await route.continue();
      return;
    }

    const resourceType = request.resourceType();
    const contentType = resourceType === "script"
      ? "application/javascript"
      : resourceType === "stylesheet"
        ? "text/css"
        : resourceType === "image"
          ? "image/svg+xml"
          : "text/html";
    const body = resourceType === "image"
      ? '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'
      : resourceType === "script" || resourceType === "stylesheet"
        ? ""
        : "<!doctype html><html><body></body></html>";
    if (!BLOCKED_THIRD_PARTY_HOSTS.has(url.hostname)) signals.requests.at(-1).unexpectedPublic = true;
    await route.fulfill({ status: 200, contentType, body });
  });

  const page = await context.newPage();
  page.on("pageerror", (error) => signals.pageErrors.push(error.stack || error.message));
  page.on("requestfailed", (request) => {
    const failure = { url: request.url(), error: request.failure()?.errorText ?? null };
    const expectedClose = signals.closing && failure.error === "net::ERR_ABORTED" && request.resourceType() === "fetch" && new URL(request.url()).origin === localOrigin;
    // Chromium can report an abort after Next's static-export HEAD probe has
    // already resolved with HTTP 200. Keep real asset/navigation failures strict.
    const completedProbe = request.method() === "HEAD" && failure.error === "net::ERR_ABORTED" && signals.successfulHeadProbes.includes(request.url());
    (completedProbe ? signals.canceledHeadProbes : expectedClose ? signals.abortedOnClose : signals.failedRequests).push(failure);
  });
  page.on("console", (message) => {
    const entry = { type: message.type(), text: message.text() };
    if (entry.type === "error") signals.consoleErrors.push(entry);
    if (entry.type === "warning") {
      if (entry.text.startsWith("You have Reduced Motion enabled on your device.")) signals.ignoredReducedMotionWarnings.push(entry);
      else signals.consoleWarnings.push(entry);
    }
  });
  page.on("response", (response) => {
    if (response.request().method() === "HEAD" && response.status() === 200 && new URL(response.url()).origin === localOrigin) {
      signals.successfulHeadProbes.push(response.url());
    }
    if (response.request().resourceType() === "image") {
      signals.imageResponses.push({ url: response.url(), status: response.status() });
    }
  });
  return { context, page, signals };
}

async function openTargetRoute(page, baseUrl, record) {
  await page.goto(`${baseUrl}${record.surface}`, { waitUntil: "networkidle", timeout: 20000 });
  if (record.surface === "/") {
    const gate = page.getByTestId("greeting-gate");
    if (await gate.isVisible().catch(() => false)) {
      await page.getByTestId("greeting-enter-home").click();
      await gate.waitFor({ state: "hidden", timeout: 10000 });
    }
  }
  await page.locator("main h1").waitFor({ state: "visible", timeout: 10000 });
}

function assertCleanSignals(signals, label) {
  assert.deepEqual(signals.pageErrors, [], `${label}: page errors`);
  assert.deepEqual(signals.consoleErrors, [], `${label}: console errors`);
  assert.deepEqual(signals.consoleWarnings, [], `${label}: console warnings`);
  assert.deepEqual(signals.failedRequests, [], `${label}: failed requests`);
  const unexpectedPublicUrls = signals.requests.filter((request) => request.unexpectedPublic === true).map((request) => request.url);
  assert.deepEqual(unexpectedPublicUrls, [], `${label}: unexpected non-allowlisted public requests: ${unexpectedPublicUrls.join(", ")}`);
}

async function runViewport(browser, baseUrl, record, viewport, reducedMotion = "no-preference") {
  const { context, page, signals } = await createContext(browser, baseUrl, viewport, reducedMotion);
  try {
    await openTargetRoute(page, baseUrl, record);
    const contract = await page.evaluate(() => {
      const landscape = getComputedStyle(document.querySelector(".landscape"));
      const rows = [...document.querySelectorAll(".archive-card, .friend-link-card, .travel-entries li, .archive-entry")];
      return {
        headings: document.querySelectorAll("main h1").length,
        decorations: document.querySelectorAll(".decorative-accent, .section-mark, .hero-code, .friend-link-avatar, .archive-id").length,
        text: document.body.innerText,
        landscape: landscape.backgroundImage,
        duration: landscape.transitionDuration,
        width: document.documentElement.scrollWidth,
        boxed: rows.filter((row) => {
          const style = getComputedStyle(row);
          return style.borderTopWidth !== "0px" || style.backgroundColor !== "rgba(0, 0, 0, 0)" || style.boxShadow !== "none";
        }).length
      };
    });
    assert.equal(contract.headings, 1, record.surface);
    assert.equal(contract.decorations, 0, record.surface);
    assert.equal(contract.boxed, 0, record.surface);
    assert.ok(contract.width <= viewport.width + 1, record.surface);
    assert.doesNotMatch(contract.text, /NODE-05|SECTION \/|FULL CABINET|NOCTURNE ARCHIVE|TRAVEL JOURNAL|HIDDEN TRACK|研究终端|[↑↓←→↗]/);
    assert.match(contract.landscape, /^url\(/);
    if (reducedMotion === "reduce") assert.equal(contract.duration, "0s");
    const requests = signals.requests.filter(({ resourceType }) => resourceType === "image").map(({ url }) => url);
    assert.ok(requests.some((url) => contract.landscape.includes(url)), "The page background must load");
    assert.deepEqual(requests.filter((url) => decorativeAccents.some((item) => url.endsWith(item.publicUrl) || url.endsWith(item.sourceFilename))), []);
    assertCleanSignals(signals, `${record.surface} ${viewport.width}`);
    let screenshot = null;
    const screenshotLabel = SCREENSHOT_WIDTH_LABELS.get(viewport.width);
    if (screenshotLabel && reducedMotion !== "reduce") {
      screenshot = `${SCREENSHOT_PREFIX}${record.id}-${screenshotLabel}.png`;
      await page.screenshot({ path: path.join(EVIDENCE_ROOT, screenshot), fullPage: true, animations: "disabled", scale: "css" });
    }
    return { viewport, contract, signals, screenshot };
  } finally {
    signals.closing = true;
    await context.close();
  }
}

async function assertZeroAccentRoute(browser, baseUrl, route, waitSelector, options = {}) {
  const { context, page, signals } = await createContext(browser, baseUrl, { width: 1440, height: 1000 });
  try {
    const httpErrors = [];
    page.on("response", (response) => {
      if (response.status() >= 400) httpErrors.push({ url: response.url(), status: response.status() });
    });
    const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle", timeout: 20000 });
    if (route === "/route-that-does-not-exist") {
      assert.equal(response.status(), 404, "Unknown routes must return an HTTP 404");
      assert.deepEqual(httpErrors, [{ url: `${baseUrl}${route}`, status: 404 }]);
      const expectedConsole = "Failed to load resource: the server responded with a status of 404 (Not Found)";
      assert(signals.consoleErrors.length <= 1 && signals.consoleErrors.every((entry) => entry.text === expectedConsole));
      signals.consoleErrors = [];
    } else {
      assert.equal(response.status(), 200);
      assert.deepEqual(httpErrors, []);
    }
    await page.locator(waitSelector).waitFor({ state: "visible", timeout: 10000 });
    if (options.greeting) assert.equal(await page.getByTestId("greeting-gate").isVisible(), true, "greeting gate must be visible for zero-accent check");
    const state = await page.evaluate((exclusions) => ({
      accentCount: document.querySelectorAll(".decorative-accent").length,
      headingCount: document.querySelectorAll("h1").length,
      exclusions: exclusions.map((selector) => ({
        selector,
        accentDescendants: Array.from(document.querySelectorAll(selector)).reduce((sum, node) => sum + node.querySelectorAll(".decorative-accent").length, 0)
      }))
    }), EXCLUSION_SELECTORS);
    assert.equal(state.accentCount, 0, `${route}: non-target route rendered an accent`);
    for (const exclusion of state.exclusions) assert.equal(exclusion.accentDescendants, 0, `${route}: excluded container ${exclusion.selector} contains an accent`);
    const registryUrls = new Set(decorativeAccents.map((record) => new URL(record.publicUrl, baseUrl).href));
    assert.deepEqual(signals.requests.filter((request) => request.resourceType === "image" && registryUrls.has(request.url)), [], `${route}: non-target route requested a decorative WebP`);
    assertCleanSignals(signals, `${route} zero-accent`);
    return { route, state, signals };
  } finally {
    signals.closing = true;
    await context.close();
  }
}

async function run() {
  const attribution = JSON.parse(await readFile(ATTRIBUTION_PATH, "utf8"));
  assertRegistryAndAttribution(attribution);
  await cleanScreenshotEvidence();
  const negativeContracts = await runNegativeContracts();
  let server;
  let browser;
  try {
    server = await startServer();
    browser = await chromium.launch({ headless: true });
    const routeResults = [];
    for (const record of decorativeAccents) {
      const widths = [];
      for (const viewport of VIEWPORTS) widths.push(await runViewport(browser, server.baseUrl, record, viewport));
      routeResults.push({ record, widths });
    }

    const reducedMotionResults = [];
    for (const record of decorativeAccents) reducedMotionResults.push(await runViewport(browser, server.baseUrl, record, VIEWPORTS.at(-1), "reduce"));

    const zeroAccentResults = [
      await assertZeroAccentRoute(browser, server.baseUrl, "/", "[data-testid='greeting-gate']", { greeting: true }),
      await assertZeroAccentRoute(browser, server.baseUrl, `/posts/${server.posts[0].slug}`, "article.prose"),
      await assertZeroAccentRoute(browser, server.baseUrl, "/route-that-does-not-exist", "[data-testid='not-found-view']")
    ];

    const screenshotFiles = (await readdir(EVIDENCE_ROOT)).filter((name) => name.startsWith(SCREENSHOT_PREFIX) && name.endsWith(".png")).sort();
    assert.equal(screenshotFiles.length, 20, "verification must write exactly 20 decorative accent screenshots");
    const allSignals = [
      ...routeResults.flatMap((result) => result.widths.map((width) => width.signals)),
      ...reducedMotionResults.map((result) => result.signals),
      ...zeroAccentResults.map((result) => result.signals)
    ];
    const summary = {
      command: COMMAND,
      generatedAt: new Date().toISOString(),
      passed: true,
      totals: {
        routes: { passed: routeResults.length, total: decorativeAccents.length },
        widths: { passed: VIEWPORTS.length, total: VIEWPORTS.length },
        routeWidthChecks: routeResults.reduce((sum, result) => sum + result.widths.length, 0),
        screenshots: screenshotFiles.length,
        failedRequests: allSignals.reduce((sum, signals) => sum + signals.failedRequests.length, 0),
        consoleErrors: allSignals.reduce((sum, signals) => sum + signals.consoleErrors.length, 0),
        consoleWarnings: allSignals.reduce((sum, signals) => sum + signals.consoleWarnings.length, 0),
        pageErrors: allSignals.reduce((sum, signals) => sum + signals.pageErrors.length, 0)
      },
      registry: decorativeAccents,
      attributionParity: { registryCount: decorativeAccents.length, derivativeCount: attribution.derivatives.length, bidirectional: true },
      viewports: VIEWPORTS,
      routeResults,
      reducedMotionResults,
      zeroAccentResults,
      negativeContracts,
      screenshots: screenshotFiles
    };
    assert.deepEqual(summary.totals.routes, { passed: 10, total: 10 });
    assert.deepEqual(summary.totals.widths, { passed: 4, total: 4 });
    assert.equal(summary.totals.routeWidthChecks, 40);
    assert.equal(summary.totals.screenshots, 20);
    assert.equal(summary.totals.failedRequests, 0);
    assert.equal(summary.totals.consoleErrors, 0);
    assert.equal(summary.totals.consoleWarnings, 0);
    assert.equal(summary.totals.pageErrors, 0);
    await writeFile(SUMMARY_PATH, `${JSON.stringify(summary, null, 2)}\n`, "utf8");
    console.log("PASS continuous backgrounds without decorative banners (10/10 routes, 4/4 widths, 20 screenshots, 0 failed requests, 0 console errors)");
  } finally {
    await Promise.allSettled([browser?.close(), server?.close()].filter(Boolean));
  }
}

const negativeCase = process.env.DECORATIVE_ACCENTS_NEGATIVE_CASE;
if (negativeCase) {
  try {
    await runNegativeChild(negativeCase);
    console.log(`PASS negative-contract ${negativeCase}`);
  } catch (error) {
    console.error(`FAIL negative-contract ${negativeCase}: ${error.message}`);
    process.exitCode = 1;
  }
} else {
  await run();
}
