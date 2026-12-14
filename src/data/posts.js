import {
  getArticleNeighbors,
  getArchivePostsByYear,
  getArchiveYears,
  getSectionRepresentativePosts,
  posts,
  sortedPosts
} from "./content.js";

export { posts };
export { sortedPosts };
export { getSectionRepresentativePosts, getArticleNeighbors, getArchiveYears, getArchivePostsByYear };

export function getTagCounts() {
  return posts.reduce((acc, post) => {
    post.tags.forEach((tag) => {
      acc[tag] = (acc[tag] ?? 0) + 1;
    });
    return acc;
  }, {});
}

// Keep Markdown and the parser out of client-side lists.
export const postSummaries = posts.map(({ content, sections, ...summary }) => summary);
