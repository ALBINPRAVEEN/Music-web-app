export async function catalog(operation, params = {}, signal) {
  const query = new URLSearchParams({ operation, ...params });
  const response = await fetch(`/api/catalog?${query}`, { signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not load music.");
  return data;
}

export function trackTitle(track) { return track?.title || track?.title_short || "Untitled track"; }
export function trackArtist(track) { return track?.artist?.name || "Unknown artist"; }
export function artwork(item, kind = "track") {
  if (kind === "track") return item?.album?.cover_medium || item?.album?.cover_small || item?.cover_medium;
  if (kind === "album") return item?.cover_medium || item?.cover_big;
  return item?.picture_medium || item?.picture_big;
}
export function duration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}
export function providerLinks(track) {
  if (!track?.id || track.local) return {};
  return {
    deezer: `https://www.deezer.com/track/${encodeURIComponent(track.id)}`,
    spotify: `https://open.spotify.com/search/${encodeURIComponent(`${trackTitle(track)} ${trackArtist(track)}`)}`,
  };
}
