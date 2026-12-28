const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;
const SPOTIFY_TYPES = new Set(["track", "album", "playlist", "artist", "episode", "show"]);

// Only recognized, provider-controlled playback endpoints may be embedded.
export function parseMediaLink(input) {
  const value = String(input ?? "").trim();
  if (value.length > 2048) throw new Error("Enter a valid YouTube or Spotify share link.");
  const uri = /^spotify:([a-z]+):([A-Za-z0-9]{22})$/.exec(value);
  if (uri && SPOTIFY_TYPES.has(uri[1])) return { provider: "spotify", type: uri[1], id: uri[2] };
  let url;
  try { url = new URL(value); } catch { throw new Error("Paste a YouTube or Spotify share link."); }
  if (url.protocol !== "https:" || url.username || url.password || url.port) throw new Error("Use a secure YouTube or Spotify link.");
  if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"].includes(url.hostname)) {
    const parts = url.pathname.split("/").filter(Boolean);
    let id = url.hostname === "youtu.be" ? parts[0] : url.searchParams.get("v") || (["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : "");
    if (!YOUTUBE_ID.test(id || "")) throw new Error("Use a YouTube video link, not a channel or search page.");
    return { provider: "youtube", id, type: "video" };
  }
  if (url.hostname === "open.spotify.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0]?.startsWith("intl-")) parts.shift();
    if (parts[0] === "embed") parts.shift();
    const [type, id] = parts;
    if (parts.length !== 2 || !SPOTIFY_TYPES.has(type) || !SPOTIFY_ID.test(id || "")) throw new Error("Use a Spotify track, album, playlist, artist, episode or show share link.");
    return { provider: "spotify", type, id };
  }
  throw new Error("Only official YouTube and Spotify share links are supported.");
}

export function embedUrl(media) {
  if (media?.provider === "youtube" && YOUTUBE_ID.test(media.id)) {
    return "https://www.youtube-nocookie.com/embed/" + media.id;
  }
  if (media?.provider === "spotify" && SPOTIFY_TYPES.has(media.type) && SPOTIFY_ID.test(media.id)) {
    return "https://open.spotify.com/embed/" + media.type + "/" + media.id;
  }
  throw new Error("Invalid media selection.");
}

export function youtubeWatchUrl(id) {
  if (!YOUTUBE_ID.test(id)) throw new Error("Invalid YouTube video.");
  return "https://www.youtube.com/watch?v=" + id;
}
