import { SiteShell } from "../src/components/SiteShell.jsx";
import { posts } from "../src/data/posts.js";
import { SiteFonts } from "../src/components/SiteFonts.jsx";
import { SITE_TITLE, SITE_DESCRIPTION } from "../src/lib/route-metadata.js";
import "../src/styles.css";

export const metadata = {
  title: { default: SITE_TITLE, template: "%s · 失眠档案馆" },
  description: SITE_DESCRIPTION
};

export default function RootLayout({ children }) {
  const postSections = Object.fromEntries(posts.map((post) => [post.slug, post.section]));
  return <html lang="zh-Hans"><head>
    <link rel="preconnect" href="https://fonts.loli.net" />
    <link rel="preconnect" href="https://gstatic.loli.net" crossOrigin="anonymous" />
  </head><body><SiteFonts /><SiteShell postSections={postSections}>{children}</SiteShell></body></html>;
}
