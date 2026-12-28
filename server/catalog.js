const API_ROOT = "https://api.deezer.com";

export class CatalogError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function buildCatalogUrl({ operation, id, q }) {
  const validId = typeof id === "string" && /^[1-9]\d{0,15}$/.test(id);
  let url;
  switch (operation) {
    case "chart":
      url = new URL("/chart/0", API_ROOT);
      break;
    case "album":
    case "playlist":
    case "track":
    case "artist":
      if (!validId) throw new CatalogError(400, "Invalid catalog ID.");
      url = new URL(`/${operation}/${id}${operation === "artist" ? "/top" : ""}`, API_ROOT);
      break;
    case "search": {
      const query = typeof q === "string" ? q.trim() : "";
      if (!query || query.length > 150) throw new CatalogError(400, "Enter a search between 1 and 150 characters.");
      url = new URL("/search", API_ROOT);
      url.searchParams.set("q", query);
      break;
    }
    default:
      throw new CatalogError(400, "Unknown catalog operation.");
  }
  url.searchParams.set("limit", "50");
  return url;
}

// Expose catalog metadata only. Listening is handled by licensed providers.
function metadataOnly(payload) {
  if (Array.isArray(payload)) return payload.map(metadataOnly);
  if (!payload || typeof payload !== "object") return payload;
  return Object.fromEntries(Object.entries(payload)
    .filter(([key]) => key !== "preview")
    .map(([key, value]) => [key, metadataOnly(value)]));
}

export async function getCatalog(params, fetcher = fetch) {
  const url = buildCatalogUrl(params);
  try {
    const response = await fetcher(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok) throw new Error("Catalog HTTP error");
    const data = await response.json();
    if (data?.error) {
      if (data.error.code === 800) throw new CatalogError(404, "This catalog item is unavailable.");
      throw new Error("Catalog API error");
    }
    if (!data || typeof data !== "object") throw new Error("Unexpected catalog response");
    return metadataOnly(data);
  } catch (error) {
    if (error instanceof CatalogError) throw error;
    throw new CatalogError(502, "The music catalog is temporarily unavailable. Please try again.");
  }
}

export async function catalogHandler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      throw new CatalogError(405, "Method not allowed.");
    }
    const params = Object.fromEntries(new URL(req.url, "http://localhost").searchParams);
    const data = await getCatalog(params);
    res.statusCode = 200;
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=120, stale-while-revalidate=300");
    res.end(JSON.stringify(data));
  } catch (error) {
    res.statusCode = error.status || 500;
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ error: error.status ? error.message : "Unexpected catalog error." }));
  }
}
