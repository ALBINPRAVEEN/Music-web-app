# Alby Music

An original music-discovery dashboard by Albin Praveen. Discover charts, albums, artist top tracks, featured playlists and search using Deezer's public metadata catalog. Save liked tracks locally, open music on Deezer or Spotify, and listen to audio files selected from your own device.

## Development

Requires Node.js 22 or later.

```sh
npm ci
npm test
npm run dev
npm run build
```

The same-origin catalog API is shared between Vite and Vercel. It validates requests, strips preview audio fields, handles provider outages, and uses a bounded upstream timeout. Commercial music playback is handled on the official provider; local file playback is performed in the browser without uploading files.

## Structure

- `src/App.jsx` — responsive discovery, browsing, library and player views
- `src/api.js` — catalog client and formatting helpers
- `src/useCatalog.js` — request lifecycle and retry
- `src/useLibrary.js` — favorite tracks and local audio management
- `src/styles.css` — responsive visual system
- `server/catalog.js` — validated metadata client and HTTP handler
- `api/catalog.js` — Vercel API entry point
- `tests/` — API validation and response tests

Production output in `dist/` is not committed. The catalog depends on Deezer availability; licensed in-app streaming would require a provider-approved integration and appropriate user authorization.
