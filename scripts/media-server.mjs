import { execFileSync } from "node:child_process";
import { copyFile, cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getArticleImageFixtureRuntime } from "./article-image-fixture-config.mjs";
import { prepareArticleMediaVerificationRuntime } from "./prepare-article-media-verification.mjs";
import { createServer } from "./serve-static.mjs";

export async function createMediaServer(port = 0) {
  const root = join(import.meta.dirname, "media-app");
  const { runtimeManifestPath, runtimeRoot, validMarkdownPath } = getArticleImageFixtureRuntime("verification");
  const { inventory, generation } = await prepareArticleMediaVerificationRuntime();
  await copyFile(runtimeManifestPath, join(root, "article-manifest.json"));
  const article = { title: inventory.title, marker: inventory.marker, content: await readFile(validMarkdownPath, "utf8") };
  await writeFile(join(root, "article.json"), JSON.stringify(article));
  execFileSync(process.execPath, [resolve("node_modules/next/dist/bin/next"), "build", root], { stdio: "inherit" });
  execFileSync(process.execPath, ["scripts/optimize-images.mjs"], { stdio: "inherit" });
  for (const assets of ["third-party", "images/optimized/third-party", "images/optimized/scenes"]) {
    await cp(resolve("public", assets), join(root, "out", assets), { recursive: true });
  }
  for (const image of Object.values(generation.manifest.images)) {
    for (const variant of image.variants) {
      const output = join(root, "out", variant.src);
      await mkdir(dirname(output), { recursive: true });
      await copyFile(join(runtimeRoot, variant.src.slice("/images/optimized/articles/".length)), output);
    }
  }
  const server = await createServer({ root, server: { port } });
  return Object.assign(server, { inventory, generation });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const server = await createMediaServer(4174);
  await server.listen();
  console.log(`Article media: ${server.resolvedUrls.local[0]}__verify__/article-images`);
}
