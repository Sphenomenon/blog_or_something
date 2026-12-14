// Keep the browser's native behavior for modified clicks and new-tab links.
export function navigateFromLink(event, navigate, link = event.currentTarget) {
  if (
    !navigate || event.defaultPrevented || event.button !== 0 ||
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
    link.hasAttribute("download") ||
    (link.target && link.target !== "_self")
  ) {
    return;
  }

  event.preventDefault();
  navigate();
}
