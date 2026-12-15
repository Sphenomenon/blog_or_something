import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import yaml from "js-yaml";
import polylabel from "polylabel";
import china from "china-map-geojson/lib/china.js";
import { geoConicConformal, geoPath } from "d3-geo";
import { loadPublicFoodMapPlaces } from "../src/features/food-map/loader-core.js";
import { assertArticleMediaManifest } from "./article-media-manifest-contract.mjs";

const contentRoot = resolve("src/content");
const generatedRoot = resolve("src/generated");

async function readYaml(filename) {
  return yaml.load(await readFile(resolve(contentRoot, filename), "utf8")) ?? {};
}

async function readModules(folder, extension, parse) {
  const names = (await readdir(resolve(contentRoot, folder))).filter((name) => name.endsWith(extension)).sort();
  return Object.fromEntries(await Promise.all(names.map(async (name) => [
    `../content/${folder}/${name}`,
    await parse(await readFile(resolve(contentRoot, folder, name), "utf8"))
  ])));
}

const [site, greeting, about, music, linksYaml, sectionsGlob, markdownModules, foodPlaceModules, manifest] = await Promise.all([
  readYaml("site.yaml"), readYaml("greeting.yaml"), readYaml("about.yaml"), readYaml("music.yaml"), readYaml("links.yaml"),
  readModules("sections", ".yaml", (text) => yaml.load(text)),
  readModules("posts", ".md", (text) => text),
  readModules("food-places", ".yaml", (text) => yaml.load(text)),
  readFile(resolve("public/images/optimized/articles/manifest.json"), "utf8").then((text) => assertArticleMediaManifest(JSON.parse(text), "public/images/optimized/articles/manifest.json"))
]);
await mkdir(generatedRoot, { recursive: true });
const values = { site, greeting, about, music, linksYaml, sectionsGlob, publicFoodMapPlaces: loadPublicFoodMapPlaces(foodPlaceModules) };
await writeFile(resolve(generatedRoot, "content.js"), Object.entries(values).map(([key, value]) => `export const ${key} = ${JSON.stringify(value)};`).join("\n") + "\n");
await writeFile(resolve(generatedRoot, "article-image-manifest.js"), `export default ${JSON.stringify(manifest)};\n`);
await writeFile(resolve(generatedRoot, "markdown.js"), `export const markdownModules = ${JSON.stringify(markdownModules)};\n`);
const { posts } = await import(`../src/data/content.js?validate=${Date.now()}`);

const projection = geoConicConformal().parallels([25, 47]).rotate([-105, 0]).fitExtent([[6, 6], [558, 468]], china);
const path = geoPath(projection).digits(1);
const cities = {
  江西: { 南昌: [115.86, 28.68] },
  安徽: { 合肥: [117.23, 31.82], 阜阳: [115.81, 32.89] },
  福建: { 厦门: [118.09, 24.48] }
};
const provinces = china.features.map((feature) => {
  const { type, coordinates } = feature.geometry;
  const polygons = type === "Polygon" ? [coordinates] : coordinates;
  // Use the widest inside point, including for concave or disconnected regions.
  const [anchor] = polygons.map((polygon) => polylabel(polygon.map((ring) => ring.map(projection)), 0.2))
    .sort((a, b) => b.distance - a.distance);
  const [[x, y], [right, bottom]] = path.bounds(feature);
  const bounds = [x, y, right - x, bottom - y].map((n) => +n.toFixed(3));
  const name = feature.properties.name;
  const stops = cities[name] && Object.entries(cities[name]).map(([city, coordinates]) => ({
    city, point: projection(coordinates).map((n) => +n.toFixed(2))
  }));
  return { name, bounds, stops, outline: path(feature), center: anchor.map((n) => +n.toFixed(1)) };
});
const names = new Set(provinces.map(({ name }) => name));
for (const post of posts.filter((item) => item.section === "travel")) {
  for (const name of [...post.provinces, ...post.visited]) {
    if (!names.has(name)) throw new Error(`[travel] ${post.slug}: unknown province "${name}"`);
  }
}
await writeFile(resolve(generatedRoot, "travel-map.js"), `export default ${JSON.stringify(provinces)};\n`);
console.log(`Generated and validated site content: ${Object.keys(markdownModules).length} posts, ${Object.keys(sectionsGlob).length} sections, public food-map projection.`);
