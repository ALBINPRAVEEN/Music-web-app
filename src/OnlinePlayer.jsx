import React, { useEffect, useRef, useState } from "react";
import { ExternalLink, Headphones, Search, X, Youtube } from "lucide-react";
import { embedUrl, parseMediaLink, youtubeWatchUrl } from "./onlinePlayback.js";

const providerLabel = { youtube: "YouTube", spotify: "Spotify" };

export default function OnlinePlayer({ initialQuery = "", initialMedia = null, onClose }) {
  const [query, setQuery] = useState(initialQuery);
  const [submitted, setSubmitted] = useState("");
  const [media, setMedia] = useState(initialMedia);
  const [results, setResults] = useState([]);
  const [nextToken, setNextToken] = useState(null);
  const [configured, setConfigured] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const pending = useRef(null);
  const active = useRef(true);
  useEffect(() => {
    const before = document.activeElement;
    dialog.current.showModal();
    active.current = true;
    const controller = new AbortController();
    fetch("/api/youtube?status=1", { signal: controller.signal }).then(response => response.json())
      .then(data => { if (active.current) setConfigured(Boolean(data.configured)); }).catch(() => {});
    return () => { active.current = false; controller.abort(); pending.current?.abort(); before?.focus(); };
  }, []);
  function submit(event) {
    event.preventDefault();
    if (/^(?:https?:|spotify:|www\.)/i.test(query.trim())) {
      try {
        const item = parseMediaLink(query);
        pending.current?.abort(); setLoading(false); setMedia(item); setError(""); setResults([]); setNextToken(null);
      } catch (err) { setError(err.message); }
      return;
    }
    search(event);
  }
  async function search(event, pageToken = null) {
    event?.preventDefault();
    const q = pageToken ? submitted : query.trim();
    if (!q || q.length > 150) { setError("Enter a search between 1 and 150 characters."); return; }
    pending.current?.abort(); const controller = new AbortController(); pending.current = controller;
    setError(""); setLoading(true);
    if (!pageToken) { setSubmitted(q); setResults([]); setNextToken(null); }
    try {
      const params = new URLSearchParams({ q });
      if (pageToken) params.set("pageToken", pageToken);
      const response = await fetch("/api/youtube?" + params, { signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Search unavailable.");
      if (!controller.signal.aborted && active.current) { setResults(items => pageToken ? [...items, ...data.items.filter(item => !items.some(prior => prior.id === item.id))] : data.items); setNextToken(data.nextPageToken); if (!data.items.length && !pageToken) setError("No embeddable music videos found."); }
    } catch (err) { if (!controller.signal.aborted && active.current) setError(err.message); }
    finally { if (!controller.signal.aborted && active.current) setLoading(false); }
  }
  return <dialog ref={dialog} className="online-dialog" onCancel={event => { event.preventDefault(); onClose(); }} aria-labelledby="online-title">
    <header className="online-header"><div><h2 id="online-title">Listen now</h2><p>Music from YouTube and Spotify, in one place.</p></div><button className="icon-button" aria-label="Close online player" onClick={onClose}><X size={24}/></button></header>
    <div className="online-unified-search">
      <form className="online-form" onSubmit={submit}><input aria-label="Search music or paste a share link" value={query} onChange={e => setQuery(e.target.value)} maxLength={2048} placeholder="Search a song, or paste a YouTube or Spotify link" required/><button className="primary-button" disabled={loading}><Search size={17}/> Search / play</button></form>
      {configured === false && <p className="online-note">YouTube search is not configured yet. Both providers' share links still open here.</p>}
      {error && <p className="online-error" role="alert">{error}</p>}
    </div>
    <div className="online-content">
      <div className="online-player-area">
        {media ? <><div className="playing-provider">{media.provider === "youtube" ? <Youtube size={18}/> : <Headphones size={18}/>} {providerLabel[media.provider]}</div>
        <iframe key={embedUrl(media)} className={media.provider === "youtube" ? "youtube-frame" : "spotify-frame"} src={embedUrl(media)} title={providerLabel[media.provider] + " embedded player"} referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen/>
        <p className="online-note">Use the controls in the player. Playback, ads and account requirements are determined by the provider.</p>
        <button className="button" onClick={() => setMedia(null)}>Close player</button></>
        : <div className="online-placeholder"><Headphones size={38}/><strong>Choose something to play</strong><p>Search for music or paste a share link. The selected player opens here without leaving Alby Music.</p></div>}
      </div>
      <section className="online-search-section">
        <h3>{submitted ? "Search results" : "Find your music"}</h3>
        {loading && <p className="online-note" role="status">Searching YouTube…</p>}
        <div className="video-results">{results.map(result => <button type="button" className="video-result" key={result.id} onClick={() => { setMedia({ provider: "youtube", type: "video", id: result.id }); setError(""); }}><div className="video-thumb">{result.thumbnail ? <img src={result.thumbnail} alt="" loading="lazy"/> : <Youtube/>}</div><span><strong>{result.title}</strong><small>{result.channel} · YouTube</small></span></button>)}</div>
        {nextToken && <button type="button" className="button" disabled={loading} onClick={event => search(event, nextToken)}>More results</button>}
        <p className="online-note">To play Spotify, paste a track, album or playlist share link in the same search box. Spotify determines whether full playback or a preview is available.</p>
        <a className="online-link" href={"https://open.spotify.com/search/" + encodeURIComponent(submitted || initialQuery)} target="_blank" rel="noopener noreferrer">Find a Spotify share link <ExternalLink size={14}/></a>
        {media?.provider === "youtube" && <div><a className="online-link" href={youtubeWatchUrl(media.id)} target="_blank" rel="noopener noreferrer">Open original on YouTube <ExternalLink size={14}/></a></div>}
      </section>
      <p className="online-note online-policy">Provider policies: <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube terms</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google privacy</a> · <a href="https://www.spotify.com/legal/end-user-agreement/" target="_blank" rel="noopener noreferrer">Spotify terms</a></p>
    </div>
  </dialog>;
}
