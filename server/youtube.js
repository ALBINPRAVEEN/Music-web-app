// This endpoint retrieves search metadata only. Playback stays in YouTube's official iframe.
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
class SearchError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function buildYouTubeSearch(query, pageToken) {
  const q = typeof query === "string" ? query.trim() : "";
  if (q.length < 1 || q.length > 150) throw new SearchError(400, "Enter a search between 1 and 150 characters.");
  if (pageToken && !/^[A-Za-z0-9_-]{1,200}$/.test(pageToken)) throw new SearchError(400, "Invalid page token.");
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  for (const [key, val] of Object.entries({ part: "snippet", type: "video", q,
    videoCategoryId: "10", videoEmbeddable: "true", videoSyndicated: "true", maxResults: "15",
    fields: "nextPageToken,items(id/videoId,snippet/title,snippet/channelTitle,snippet/thumbnails/medium/url)" })) url.searchParams.set(key, val);
  if (pageToken) url.searchParams.set("pageToken", pageToken);
  return url;
}
export async function searchYouTube({ q, pageToken }, { key = process.env.YOUTUBE_API_KEY, fetcher = fetch } = {}) {
  const url = buildYouTubeSearch(q, pageToken);
  if (!key) throw new SearchError(503, "YouTube search is not configured yet. Paste a YouTube share link to use the embedded player.");
  try {
    const response = await fetcher(url, { headers: { Accept: "application/json", "X-Goog-Api-Key": key },
      redirect: "error", signal: AbortSignal.timeout(8000) });
    if (response.status === 403 || response.status === 429) throw new SearchError(429, "YouTube search is temporarily limited. Try again later or paste a share link.");
    if (!response.ok) throw new SearchError(502, "YouTube search is temporarily unavailable.");
    const data = await response.json();
    if (!Array.isArray(data?.items)) throw new SearchError(502, "Unexpected search response.");
    return {
      items: data.items.filter(item => YOUTUBE_ID.test(item?.id?.videoId || "")).map(item => {
        const snippet = item.snippet || {};
        let thumbnail = "";
        try { const image = new URL(snippet.thumbnails?.medium?.url); if (image.protocol === "https:" && image.hostname === "i.ytimg.com") thumbnail = image.href; } catch {}
        return { id: item.id.videoId, title: String(snippet.title || "Untitled video"), channel: String(snippet.channelTitle || ""), thumbnail };
      }),
      nextPageToken: typeof data.nextPageToken === "string" && /^[A-Za-z0-9_-]{1,200}$/.test(data.nextPageToken) ? data.nextPageToken : null
    };
  } catch (error) {
    if (error instanceof SearchError) throw error;
    throw new SearchError(502, "Unable to contact YouTube. Please try again.");
  }
}
export async function youtubeHandler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    if (req.method !== "GET") { res.setHeader("Allow", "GET"); throw new SearchError(405, "Method not allowed."); }
    const params = Object.fromEntries(new URL(req.url, "http://localhost").searchParams);
    // Configuration status never discloses the key.
    const data = params.status === "1" ? { configured: Boolean(process.env.YOUTUBE_API_KEY) } : await searchYouTube(params);
    res.statusCode = 200;
    res.setHeader("Cache-Control", params.status === "1" ? "no-store" : "public, max-age=60, s-maxage=1800");
    res.end(JSON.stringify(data));
  } catch (error) {
    res.statusCode = error.status || 500;
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ error: error.status ? error.message : "Unexpected search error." }));
  }
}
