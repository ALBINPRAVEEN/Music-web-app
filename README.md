# Alby Music

Original music listening dashboard powered by Audius' official public catalog. No user account, paid music subscription, self-hosted audio, or embedded player is required for publicly available recordings. The player respects the artist's published access restrictions.

## Development

```sh
npm ci
npm test
npm run dev
npm run build
```

No API key is required for the basic public catalog. For higher official free-tier quotas, optionally configure **AUDIUS_API_KEY** and **VITE_AUDIUS_API_KEY** in Vercel Production using the public Audius API key (not the secret bearer token). The user initiates playback directly via the provider's official streaming endpoint; Alby Music never downloads, proxies, extracts, stores or rehosts songs. Only public streamable tracks are shown and the provider may deny access or remove content at any time.

The catalog and user-created local library are session-scoped in accordance with provider API terms; no provider metadata or recordings are cached across sessions. Playlist and likes changes are local to the current browser tab, not written to Audius accounts.

See [API Terms](https://redirect.audius.co/documents/ApiTerms.pdf) and [Audius privacy policy](https://audius.co/privacy). Other provider catalogs and protected music extraction are not included.

## Source

- `src/App.jsx` — discovery, collections, search, library, queue and player UI
- `src/usePlayer.js` — native HTML audio controls and Media Session
- `src/useLibrary.js` — session playlists and favorites
- `src/api.js` — catalog requests, allowlisted playback endpoint, timing
- `server/catalog.js` / `api/catalog.js` — same-origin metadata API
- `tests/` — access rules and playback URL tests
