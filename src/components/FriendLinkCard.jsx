import { SharedText } from "./SharedText.jsx";

export function FriendLinkCard({ link }) {
  return (
    <a href={link.url} target="_blank" rel="noopener noreferrer" className="friend-link-card">
      <strong className="friend-link-name"><SharedText>{link.name}</SharedText></strong>
      <span className="friend-link-domain">{new URL(link.url).hostname.replace(/^www\./, "")}</span>
      <p className="friend-link-desc"><SharedText>{link.description}</SharedText></p>
      <span className="sr-only">（在新标签页打开）</span>
    </a>
  );
}
