"use client";

import { SharedText } from "../components/SharedText.jsx";
import { useMemo, useState } from "react";
import { getSectionBySlug } from "../data/sections.js";
import { site } from "../data/yaml-loader.js";
import Link from "next/link";

export function ArchiveView({ posts }) {
  const byYear = useMemo(() => Map.groupBy(posts, (post) => post.year), [posts]);
  const archiveYears = [...byYear.keys()];
  const [selectedYear, setSelectedYear] = useState(() => archiveYears[0] ?? "");

  const yearIndex = archiveYears.indexOf(selectedYear);
  const activeYear = yearIndex === -1 ? archiveYears[0] ?? "" : selectedYear;
  const activeIndex = activeYear ? archiveYears.indexOf(activeYear) : -1;
  const archivePosts = byYear.get(activeYear) ?? [];
  const previousYear = activeIndex > 0 ? archiveYears[activeIndex - 1] : null;
  const nextYear = activeIndex >= 0 && activeIndex < archiveYears.length - 1 ? archiveYears[activeIndex + 1] : null;
  const months = Array.from(archivePosts.reduce((groups, post) => {
    const month = post.date.slice(5, 7);
    if (!groups.has(month)) groups.set(month, []);
    groups.get(month).push(post);
    return groups;
  }, new Map()));

  return (
    <section className="page-panel page-panel--archive" aria-labelledby="archive-title">
      <h1 id="archive-title"><SharedText>{site.archive_page_title}</SharedText></h1>
      {archiveYears.length > 0 ? <nav className="archive-pagination" aria-label="归档年份分页">
        <button
          data-testid="archive-year-prev"
          type="button"
          onClick={() => previousYear && setSelectedYear(previousYear)}
          disabled={!previousYear}
          aria-disabled={!previousYear}
        >
          较新一年
        </button>
        <div className="archive-pagination__status" aria-live="polite">
          <span data-testid="archive-year-label">{activeYear || "—"}</span>
          <em data-testid="archive-year-position">
            {activeIndex >= 0 ? `${activeIndex + 1} / ${archiveYears.length}` : "0 / 0"}
          </em>
        </div>
        <button
          data-testid="archive-year-next"
          type="button"
          onClick={() => nextYear && setSelectedYear(nextYear)}
          disabled={!nextYear}
          aria-disabled={!nextYear}
        >
          较早一年
        </button>
      </nav> : null}

      {archiveYears.length === 0 ? (
        <div className="archive-empty-state" role="status">
          <p><SharedText>档案馆当前还没有可归档的文章。</SharedText></p>
          <p><SharedText>首篇文章入库后，年份分柜会自动建立。</SharedText></p>
        </div>
      ) : (
        <div className="archive-ledger">
          <nav className="archive-year-index" aria-label="选择归档年份">
            <div>
              {archiveYears.map((year) => (
                <button key={year} type="button" onClick={() => setSelectedYear(year)}
                  aria-pressed={activeYear === year} aria-controls="archive-year-entries"
                  data-testid={`archive-select-year-${year}`}>
                  <span>{year}</span><small>{byYear.get(year).length} 篇</small>
                </button>
              ))}
            </div>
          </nav>
          <section className="archive-group" id="archive-year-entries" aria-labelledby="archive-year-heading">
            <h2 id="archive-year-heading" className="sr-only" data-testid="archive-year-heading" className="sr-only"><SharedText>{activeYear || "—"}</SharedText></h2>
            {months.map(([month, monthPosts]) => (
              <section className="archive-month" key={`${activeYear}-${month}`} aria-labelledby={`archive-month-${month}`}>
                <h3 id={`archive-month-${month}`}><span>{month}</span><SharedText> 月 </SharedText><small>{monthPosts.length} 篇</small></h3>
                <ol>
                  {monthPosts.map((post) => (
                    <li key={post.id}>
                      <Link prefetch={false} className="archive-entry" data-testid={`archive-view-${post.id}`} href={`/posts/${post.slug}`}>
                        <time dateTime={post.date}>{post.date.slice(5).replace("-", ".")}</time>
                        <span className="archive-entry__copy">
                          <strong><SharedText>{post.title}</SharedText></strong>
                          <span>{getSectionBySlug(post.section)?.label ?? post.section}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </section>
        </div>
      )}
    </section>
  );
}
