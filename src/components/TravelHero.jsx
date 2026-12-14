import { useState } from "react";
import Link from "next/link";
import { SharedText } from "./SharedText.jsx";
import { ProvinceShape } from "./ProvinceShape.jsx";
import provinces from "../generated/travel-map.js";

export default function TravelHero({ section, posts, province }) {
  const [hover, setHover] = useState("");
  const [preview, setPreview] = useState([]);
  const stories = posts.filter((post) => post.provinces.length);
  const byProvince = new Map();
  for (const post of stories) {
    for (const name of post.provinces) {
      if (!byProvince.has(name)) byProvince.set(name, []);
      byProvince.get(name).push(post);
    }
  }
  const visited = new Set([...byProvince.keys(), ...posts.flatMap((post) => post.visited)]);
  const here = hover || province;
  const entries = !province ? posts : byProvince.get(province) ?? posts.filter((post) => post.visited.includes(province));

  function status(name) {
    if (byProvince.has(name)) return `${byProvince.get(name).length} 篇游记`;
    return visited.has(name) ? "去过，待写" : "暂无记录";
  }

  function toggle(name) {
    setHover("");
    setPreview([]);
    const url = new URL(window.location.href);
    if (name && name !== province) url.searchParams.set("province", name);
    else url.searchParams.delete("province");
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <header className="travel-intro">
        <h1 id="section-title-travel"><SharedText>{section.label}</SharedText></h1>
        <p>{section.subtitle}</p>
      </header>
      <figure className="travel-atlas">
        <div className="travel-map" role="group" aria-label="中国省级游记地图">
          {provinces.map((region) => {
            const { name, outline, center } = region;
            const active = visited.has(name);
            const written = byProvince.has(name);
            return (
              <ProvinceShape key={name} region={region} frame={[0, 0, 564, 474]} shared={written || province === name}>
                <path d={outline} data-province={name} data-anchor={center.join(",")}
                  data-kind={written ? "written" : active ? "visited" : "empty"}
                  data-highlight={hover ? hover === name : preview.includes(name)}
                  role="button" aria-label={`${name}，${status(name)}`}
                  aria-disabled={!active} aria-pressed={province === name} tabIndex={active ? 0 : -1}
                  onMouseEnter={() => setHover(name)} onMouseLeave={() => setHover("")}
                  onFocus={() => setHover(name)} onBlur={() => setHover("")}
                  onClick={() => active && toggle(name)}
                  onKeyDown={(event) => {
                    if (active && (event.key === "Enter" || event.key === " ")) {
                      event.preventDefault();
                      toggle(name);
                    }
                  }}
                />
                {written && <text x={center[0]} y={center[1]} textAnchor="middle" dominantBaseline="central">{name}</text>}
              </ProvinceShape>
            );
          })}
        </div>
        <figcaption className="travel-readout">
          {here ? `${here} · ${status(here)}` : <>
            <span data-kind="written">有游记</span><span data-kind="visited">去过待写</span>
          </>}
        </figcaption>
      </figure>
      <div className="travel-directory">
        <nav className="travel-index" aria-label="按省市查看游记">
          <button type="button" aria-pressed={!province} onClick={() => toggle("")}>全部</button>
          {[...byProvince.keys()].map((name) => (
            <button type="button" key={name} aria-pressed={province === name} onClick={() => toggle(name)}
              onMouseEnter={() => setHover(name)} onMouseLeave={() => setHover("")}>{name}</button>
          ))}
        </nav>
        <div aria-live="polite">
          {province && !byProvince.has(province) && <p className="section-empty-state">{province}的游记还没写。</p>}
          <ol className="travel-entries" key={province}>
            {entries.map((post) => {
              const filter = province && post.provinces.length !== 1 ? `?province=${encodeURIComponent(province)}` : "";
              const highlight = () => setPreview(province ? [province] : post.provinces);
              return (
                <li key={post.slug}>
                  <Link href={`/posts/${post.slug}${filter}`} prefetch={false} data-testid={`archive-card-${post.id}`}
                    onMouseEnter={highlight} onMouseLeave={() => setPreview([])}
                    onFocus={highlight} onBlur={() => setPreview([])}>
                    <strong className="travel-title" style={{ viewTransitionName: `story-${post.slug}` }}>{post.title}</strong>
                    {post.provinces.length > 0 && <span>{post.excerpt}</span>}
                    <time dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </>
  );
}
