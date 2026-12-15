/**
 * optimize-images.mjs
 *
 * Standalone script using sharp to optimize background and CMS-uploaded images.
 * Produces WebP copies and lightweight AVIF backgrounds, illustrations and avatar.
 *
 * Usage: npm run optimize-images
 *
 * Input directories:
 *   - backgrounds/         (7 background images: tech.png, essay.png, etc.)
 *   - public/images/uploads/  (CMS uploads, if any)
 *
 * Output directory:
 *   - public/images/optimized/  (copied to out/ by Next static export)
 */

import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

// ── Configuration ──────────────────────────────────────────────────────────
const QUALITY = 80;
const MAX_WIDTH = 1920;

const SOURCE_DIRS = [
  { root: "backgrounds", relative: "" },
  {
    root: "public/images/uploads",
    relative: "public/images/uploads",
  },
];

const OUTPUT_ROOT = "public/images/optimized";

// ── Helpers ────────────────────────────────────────────────────────────────
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg"]);

function isImageFile(name) {
  return IMAGE_EXTENSIONS.has(path.extname(name).toLowerCase());
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// ── Main ───────────────────────────────────────────────────────────────────
async function writeScene(input, name, width, quality) {
  const output = path.join(OUTPUT_ROOT, "scenes", name + ".avif");
  if (fs.existsSync(output) && fs.statSync(output).mtimeMs >= fs.statSync(input).mtimeMs) return;
  await sharp(input).resize({ width, withoutEnlargement: true }).avif({ quality, effort: 4 }).toFile(output);
}

async function optimize() {
  let totalOptimized = 0;

  ensureDir(path.join(OUTPUT_ROOT, "scenes", "journeys"));
  await writeScene("public/images/avatar.jpg", "avatar", 216, 54);
  await writeScene("public/third-party/scp-ambrose-dusk/page-dusk-bridge.jpg", "page-dusk-bridge", 1600, 46);
  for (const file of fs.readdirSync("public/images/journeys").filter((file) => file.endsWith(".webp"))) {
    const input = path.join("public/images/journeys", file);
    const name = "journeys/" + path.parse(file).name;
    await writeScene(input, name, 1920, 54);
    await writeScene(input, name + "-small", 1200, 54);
  }

  for (const { root, relative } of SOURCE_DIRS) {
    if (!fs.existsSync(root)) {
      console.log(`  Skipping (not found): ${root}`);
      continue;
    }

    const entries = fs.readdirSync(root);
    const imageFiles = entries.filter(isImageFile);

    if (imageFiles.length === 0) {
      console.log(`  No images to process in: ${root}`);
      continue;
    }

    for (const file of imageFiles) {
      const inputPath = path.join(root, file);
      const baseName = path.parse(file).name;
      if (root === "backgrounds") await writeScene(inputPath, baseName, 1600, 44);
      const outputFile = `${baseName}.webp`;
      const outputPath = path.join(OUTPUT_ROOT, outputFile);

      // Skip if already exists (avoid re-processing)
      if (fs.existsSync(outputPath)) {
        console.log(`  Skipping (already exists): ${file} → ${outputFile}`);
        continue;
      }

      try {
        await sharp(inputPath)
          .webp({ quality: QUALITY })
          .resize({ width: MAX_WIDTH, withoutEnlargement: true })
          .toFile(outputPath);

        console.log(`  Optimizing: ${file} → ${outputFile} ✓`);
        totalOptimized++;
      } catch (err) {
        console.error(`  ERROR: ${file} — ${err.message}`);
        process.exitCode = 1;
      }
    }
  }

  console.log(`\nDone. ${totalOptimized} image${totalOptimized !== 1 ? "s" : ""} optimized.`);
  process.exit(process.exitCode ?? 0);
}

optimize();
