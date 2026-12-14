import Link from "next/link";
import { site } from "../src/data/yaml-loader.js";
import { SharedText } from "../src/components/SharedText.jsx";

export default function NotFound() {
  return (
    <div data-testid="not-found-view">
      <h1><SharedText>{site.error_404_title}</SharedText></h1>
      <p><SharedText>{site.error_404_body}</SharedText></p>
      <Link href="/">{site.error_404_button}</Link>
    </div>
  );
}
