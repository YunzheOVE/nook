// Turn a YouTube or Spotify share link into an embeddable player URL. Returns null for anything else.
export function embedUrl(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, "");
  if (host === "youtube.com" || host === "youtu.be") {
    const list = url.searchParams.get("list");
    const id = host === "youtu.be" ? url.pathname.slice(1) : url.searchParams.get("v") ?? url.pathname.split("/").pop();
    if (list && !url.searchParams.get("v")) return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`;
    if (id && /^[\w-]{6,}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    return null;
  }
  if (host === "open.spotify.com") {
    const m = url.pathname.match(/^\/(?:intl-\w+\/)?(track|album|playlist|episode|show)\/(\w+)/);
    return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null;
  }
  return null;
}
