# Alby Music

An original responsive music discovery and listening dashboard by Albin Praveen.

- Browse Deezer catalog metadata (charts, albums, artists and playlists).
- Search embeddable YouTube music and browse catalog matches in a shared search view.
- Paste a YouTube or Spotify share link into the search box to open the official player within Alby Music.
- Save catalog favorites and play local audio without uploading files.

Spotify controls availability, previews, account requirements and advertising; a Spotify catalog API is not configured. YouTube controls playback, availability and ads. This app does not extract or host provider audio.

## Development

Requires Node.js 22 or later.

```sh
npm ci
npm test
npm run dev
npm run build
```

Set `YOUTUBE_API_KEY` in your server environment or Vercel Production environment (not a client-side VITE variable). Enable YouTube Data API v3 and restrict the key to that API. The search endpoint returns metadata only, validates input and handles quota errors; use caching and monitor your Google API quota. Official share links still work without a key.

## Structure

- `src/App.jsx` — discovery, browsing, search, library and local playback
- `src/OnlinePlayer.jsx` — common playback interface and provider search
- `src/onlinePlayback.js` — validated provider links and embed URLs
- `src/useCatalog.js`, `src/useLibrary.js`, `src/api.js` — catalog and library state
- `server/catalog.js`, `server/youtube.js` — validated metadata APIs
- `api/` — Vercel function entry points
- `tests/` — API, validation and response tests

Production output in `dist/` is not committed. Provider policies and account capabilities apply.
