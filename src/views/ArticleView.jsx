import { SharedText } from "../components/SharedText.jsx";
import { ArticleMediaFigure, ArticleMediaGallery } from "../components/ArticleMedia.jsx";
import { ArticleCodeBlock } from "../components/ArticleTools.jsx";
import { ArticleReader } from "../components/ArticleReader.jsx";
import provinces from "../generated/travel-map.js";
import { getArticleNeighbors } from "../data/posts.js";
import { parseArticleMarkdown } from "../article-media.js";

// Cues belong to these passages, independent of their order or length.
const journeys = {
  jiangxi: { opening: "arrival", closing: "lights", turn: "基建完善的现代", ending: "我很喜欢。" },
  anhui: { opening: "north", closing: "return", station: "到达合肥站", turn: "固然，此行", ending: "今后大概" },
  minzhe: { opening: "harbor", closing: "workbench", turn: "出发时只带了", ending: "原本只是奔着" }
};

function renderInline(text, keyPrefix) {
  const nodes = [];
  let cursor = 0;
  let nodeIndex = 0;

  // Combined inline pattern — bold first (since ** contains *), then italic, code, strikethrough, link
  const inlinePattern = /(\*\*|__)(.+?)\1|(\*|_)((?:(?!\3).)+?)\3|`([^`\n]+)`|~~(.+?)~~|\[([^\]]+)\]\(([^)\s]+)\)/g;

  let match;
  while ((match = inlinePattern.exec(text)) !== null) {
    // Push plain text before this match
    if (match.index > cursor) {
      nodes.push(text.slice(cursor, match.index));
    }

    if (match[1] !== undefined) {
      // Bold: **text** or __text__ (groups 1=delim, 2=content)
      nodes.push(<strong key={`${keyPrefix}-s-${nodeIndex}`}><SharedText>{match[2]}</SharedText></strong>);
      nodeIndex++;
    } else if (match[3] !== undefined) {
      // Italic: *text* or _text_ (groups 3=delim, 4=content)
      nodes.push(<em key={`${keyPrefix}-e-${nodeIndex}`}><SharedText>{match[4]}</SharedText></em>);
      nodeIndex++;
    } else if (match[5] !== undefined) {
      // Code: `text` (group 5=content)
      nodes.push(<code key={`${keyPrefix}-c-${nodeIndex}`}>{match[5]}</code>);
      nodeIndex++;
    } else if (match[6] !== undefined) {
      // Strikethrough: ~~text~~ (group 6=content)
      nodes.push(<del key={`${keyPrefix}-d-${nodeIndex}`}><SharedText>{match[6]}</SharedText></del>);
      nodeIndex++;
    } else if (match[7] !== undefined) {
      // Link: [text](url) (groups 7=text, 8=url)
      nodes.push(
        <a key={`${keyPrefix}-link-${nodeIndex}`} href={match[8]} target="_blank" rel="noreferrer">
          <SharedText>{match[7]}</SharedText>
        </a>
      );
      nodeIndex++;
    }

    cursor = match.index + match[0].length;
  }

  // Push remaining text after last match
  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return nodes.length ? nodes.map((node, index) => typeof node === "string" ? <SharedText key={`${keyPrefix}-text-${index}`}>{node}</SharedText> : node) : <SharedText>{text}</SharedText>;
}

function hasFrontmatterSections(postSections) {
  if (!Array.isArray(postSections) || !postSections.length) {
    return false;
  }

  return !(postSections.length === 1 && postSections[0] === "正文");
}

function buildTocItems(postSections, headings) {
  if (!hasFrontmatterSections(postSections)) {
    return headings;
  }

  const availableHeadings = [...headings];
  const frontmatterSections = postSections.map((section) => {
    const matchingHeadingIndex = availableHeadings.findIndex((heading) => heading.label === section);

    if (matchingHeadingIndex === -1) {
      return null;
    }

    const [matchingHeading] = availableHeadings.splice(matchingHeadingIndex, 1);
    return {
      id: matchingHeading.id,
      label: section
    };
  });

  return frontmatterSections.every(Boolean) ? frontmatterSections : headings;
}

function getArticleMediaPositions(blocks) {
  let galleryOrder = 0;
  let mediaOrder = 0;

  return blocks.map((block) => {
    if (block.type === "image") {
      mediaOrder += 1;
      return { mediaOrder, galleryOrder: null };
    }

    if (block.type === "gallery") {
      galleryOrder += 1;
      const mediaStartOrder = mediaOrder + 1;
      mediaOrder += block.images.length;
      return { mediaStartOrder, galleryOrder };
    }

    return null;
  });
}

function articleLink(post) {
  return post && { id: post.id, slug: post.slug, title: post.title };
}

export function ArticleView({ post, verificationOnly = false }) {
  const { content, sections, ...summary } = post;
  const articleSource = post.slug || post.id || "<article>";
  const { blocks, headings, errors: articleMediaErrors } = parseArticleMarkdown(content, { source: articleSource });
  const articleMediaPositions = getArticleMediaPositions(blocks);
  const tocSections = buildTocItems(sections, headings);
  const journey = post.section === "travel" ? journeys[post.slug] : undefined;
  const regions = post.section === "travel"
    ? provinces.filter(({ name }) => post.provinces.includes(name) || post.visited.includes(name))
    : [];
  const neighbors = verificationOnly ? {} : getArticleNeighbors(post.slug, post.section);

  return (
    <ArticleReader post={summary} regions={regions} journey={journey} tocSections={tocSections} verificationOnly={verificationOnly}
      previousArticle={articleLink(neighbors.previous)} nextArticle={articleLink(neighbors.next)}>
    {process.env.NODE_ENV !== "production" && articleMediaErrors.length ? (
      <aside className="article-media-errors" aria-label="Article media errors" data-testid="article-media-errors">
        <p><SharedText>Some article media could not be rendered.</SharedText></p>
        <ul>
          {articleMediaErrors.map((error, errorIndex) => (
            <li key={`${error.code}-${error.line}-${errorIndex}`}>
              {error.source}:{error.line} {error.code}: {error.message}
            </li>
          ))}
        </ul>
      </aside>
    ) : null}

    {blocks.map((block, blockIndex) => {
      const key = `block-${blockIndex}`;
      const cue = journey && block.text ? {
        "data-journey-turn": block.text.startsWith(journey.turn) || undefined,
        "data-journey-station": (journey.station && block.text.startsWith(journey.station)) || undefined,
        "data-journey-ending": block.text.startsWith(journey.ending) || undefined
      } : null;

      if (block.type === "image") {
        return (
          <ArticleMediaFigure
            key={key}
            image={{ ...block, articleSource }}
            mediaOrder={articleMediaPositions[blockIndex].mediaOrder}
          />
        );
      }

      if (block.type === "gallery") {
        return (
          <ArticleMediaGallery
            key={key}
            block={block}
            galleryOrder={articleMediaPositions[blockIndex].galleryOrder}
            mediaStartOrder={articleMediaPositions[blockIndex].mediaStartOrder}
            articleSource={articleSource}
          />
        );
      }

      if (block.type === "h2") {
        return <h2 key={key} id={block.id}><SharedText>{block.text}</SharedText></h2>;
      }

      if (block.type === "h3") {
        return <h3 key={key} id={block.id}><SharedText>{block.text}</SharedText></h3>;
      }

      if (block.type === "blockquote") {
        return <blockquote key={key} {...cue}>{renderInline(block.text, key)}</blockquote>;
      }

      if (block.type === "code") {
        if (!verificationOnly) return <ArticleCodeBlock key={key} code={block.code} language={block.language} />;
        return (
          <pre key={key}>
            <code data-language={block.language || undefined}>{block.code}</code>
          </pre>
        );
      }

      if (block.type === "ul") {
        return (
          <ul key={key}>
            {block.items.map((item, itemIndex) => (
              <li key={`${key}-item-${itemIndex}`}>{renderInline(item, `${key}-item-${itemIndex}`)}</li>
            ))}
          </ul>
        );
      }

      if (block.type === "ol") {
        return (
          <ol key={key}>
            {block.items.map((item, itemIndex) => (
              <li key={`${key}-item-${itemIndex}`}>{renderInline(item, `${key}-item-${itemIndex}`)}</li>
            ))}
          </ol>
        );
      }

      if (block.type === "table") {
        return (
          <table key={key}>
            <thead>
              <tr>
                {block.headers.map((header, headerIndex) => (
                  <th key={`${key}-head-${headerIndex}`}>{renderInline(header, `${key}-head-${headerIndex}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={`${key}-row-${rowIndex}`}>
                  {row.map((cell, cellIndex) => (
                    <td key={`${key}-row-${rowIndex}-cell-${cellIndex}`}>
                      {renderInline(cell, `${key}-row-${rowIndex}-cell-${cellIndex}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      }

      return <p key={key} {...cue}><SharedText>{renderInline(block.text, key)}</SharedText></p>;
    })}
    </ArticleReader>
  );
}
