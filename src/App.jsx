import React, { useEffect, useRef, useState } from "react";
import { BrowserRouter, NavLink, Redirect, Route, Switch, useHistory, useLocation, useParams } from "react-router-dom";
import { ArrowDownToLine, ArrowRight, AudioLines, ChevronLeft, ChevronRight, CircleAlert, Disc3, ExternalLink, FolderOpen, Headphones, Heart, Home, ListMusic, Menu, Music2, Pause, Play, Search, SkipBack, SkipForward, Upload, UserRound, Volume2, X } from "lucide-react";
import { artwork, duration, providerLinks, trackArtist, trackTitle } from "./api";
import { useCatalog } from "./useCatalog";
import { useLibrary } from "./useLibrary";
import OnlinePlayer from "./OnlinePlayer";
import { parseMediaLink } from "./onlinePlayback";
import "./styles.css";

const sections = [
  { to: "/player/discover", label: "Discover", icon: Home },
  { to: "/player/tracks", label: "Top tracks", icon: AudioLines },
  { to: "/player/albums", label: "Albums", icon: Disc3 },
  { to: "/player/artists", label: "Artists", icon: UserRound },
  { to: "/player/playlists", label: "Playlists", icon: ListMusic },
];
const libraries = [
  { to: "/player/favorites", label: "Liked tracks", icon: Heart },
  { to: "/player/local", label: "Local audio", icon: FolderOpen },
];

function Cover({ item, kind = "track", className = "" }) {
  const [failed, setFailed] = useState(false);
  const src = artwork(item, kind);
  useEffect(() => setFailed(false), [src]);
  return <div className={`cover ${kind === "artist" ? "round-cover" : ""} ${className}`}>
    {src && !failed ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} /> : <Music2 aria-hidden="true" size={32}/>}
  </div>;
}

function Sidebar({ open, onClose, favorites, onOnline }) {
  const nav = items => items.map(({ to, label, icon: Icon }) =>
    <NavLink key={to} exact to={to} activeClassName="active" onClick={onClose}><Icon size={19}/><span>{label}</span>{label === "Liked tracks" && favorites > 0 && <small>{favorites}</small>}</NavLink>);
  return <>
    {open && <button className="scrim" onClick={onClose} aria-label="Close menu"/>}
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <NavLink className="brand" to="/player/discover" onClick={onClose}><span className="brand-mark"><AudioLines size={26}/></span><span>Alby<span className="brand-accent">.</span><small>MUSIC</small></span></NavLink>
      <button className="mobile-close icon-button" onClick={onClose} aria-label="Close menu"><X size={22}/></button>
      <div className="nav-label">EXPLORE</div>
      <nav className="nav-list">{nav(sections)}<button className="nav-online" onClick={() => { onClose(); onOnline(); }}><Headphones size={19}/><span>Play online</span></button></nav>
      <div className="nav-label">YOUR LIBRARY</div>
      <nav className="nav-list">{nav(libraries)}</nav>
      <div className="sidebar-bottom"><Headphones size={21}/><div><strong>Find your sound</strong><span>Deezer catalog · provider players</span></div></div>
    </aside>
  </>;
}

function Header({ onMenu, onMedia }) {
  const history = useHistory();
  const location = useLocation();
  const [search, setSearch] = useState(new URLSearchParams(location.search).get("q") || "");
  useEffect(() => {
    if (location.pathname === "/player/search") setSearch(new URLSearchParams(location.search).get("q") || "");
  }, [location.pathname, location.search]);
  return <header className="topbar">
    <button className="icon-button mobile-menu" onClick={onMenu} aria-label="Open menu"><Menu size={23}/></button>
    <div className="history-controls">
      <button className="icon-button" onClick={() => history.goBack()} aria-label="Go back"><ChevronLeft size={22}/></button>
      <button className="icon-button" onClick={() => history.goForward()} aria-label="Go forward"><ChevronRight size={22}/></button>
    </div>
    <form className="search-box" role="search" onSubmit={event => { event.preventDefault(); if (/^(https?:|spotify:)/i.test(search.trim())) { onMedia(search); } else if (search.trim()) history.push(`/player/search?q=${encodeURIComponent(search.trim())}`); }}>
      <Search size={19}/><input aria-label="Search music" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search music or paste a share link…" maxLength={2048}/><button aria-label="Submit search">Search</button>
    </form>
    <NavLink className="library-shortcut" to="/player/local"><FolderOpen size={18}/><span>My library</span></NavLink>
  </header>;
}

function Status({ state, empty = false, emptyMessage = "Nothing to show yet.", children }) {
  if (state?.loading) return <div className="status-panel" role="status"><span className="spinner"/>Loading music…</div>;
  if (state?.error) return <div className="status-panel" role="alert"><CircleAlert size={28}/><strong>Unable to load music</strong><p>{state.error}</p><button className="button" onClick={state.retry}>Try again</button></div>;
  if (empty) return <div className="status-panel"><Music2 size={30}/><p>{emptyMessage}</p></div>;
  return children;
}

function Card({ item, kind, onSelect, queue }) {
  const history = useHistory();
  const title = kind === "track" ? trackTitle(item) : item.title || item.name;
  const subtitle = kind === "track" || kind === "album" ? item.artist?.name : kind === "artist" ? "Artist" : "Playlist";
  function activate() { kind === "track" ? onSelect(item, queue) : history.push(`/player/${kind}s/${item.id}`); }
  return <button className="music-card" onClick={activate}>
    <div className="card-art"><Cover item={item} kind={kind}/><span className="card-action">{kind === "track" ? <Headphones size={19}/> : <ArrowRight size={20}/>}</span></div>
    <strong title={title}>{title}</strong><span title={subtitle}>{subtitle}</span>
  </button>;
}

function Shelf({ title, kind, items, onSelect }) {
  return <section className="shelf"><div className="section-heading"><h2>{title}</h2><NavLink to={`/player/${kind}s`}>View all <ArrowRight size={16}/></NavLink></div>
    <div className="cards-grid shelf-grid">{items.slice(0, 6).map(item => <Card key={item.id} item={item} kind={kind} onSelect={onSelect} queue={items}/>)}</div>
  </section>;
}

function TrackList({ tracks, onSelect, library, selected }) {
  return <div className="track-list">
    {tracks.map((track, index) => <div className={`track-row ${selected?.id === track.id ? "selected-row" : ""}`} key={track.id}>
      <span className="track-index">{String(index + 1).padStart(2, "0")}</span>
      <button className="track-main" onClick={() => onSelect(track, tracks)}><Cover item={track}/><span><strong>{trackTitle(track)}</strong><small>{trackArtist(track)}</small></span></button>
      <span className="track-album">{track.album?.title || (track.local ? "On this device" : "—")}</span>
      {track.local ? <span aria-hidden="true"/> : <button className={`icon-button like-button ${library.isFavorite(track) ? "liked" : ""}`} onClick={() => library.toggleFavorite(track)} aria-label={library.isFavorite(track) ? "Remove from liked tracks" : "Like track"}><Heart size={18} fill={library.isFavorite(track) ? "currentColor" : "none"}/></button>}
      <span className="track-duration">{track.duration ? duration(track.duration) : "—"}</span>
      <button className="track-select" onClick={() => onSelect(track, tracks)} aria-label={track.local ? "Play local track" : "Select track"}>{track.local ? <Play size={18}/> : <Headphones size={18}/>}</button>
    </div>)}
  </div>;
}

function Discover({ onSelect, library, selected }) {
  const state = useCatalog("chart");
  const chart = state.data;
  const hero = chart?.albums?.data?.[0];
  return <Status state={state}>
    <div className="eyebrow">EXPLORE MUSIC</div>
    <div className="hero">
      <div className="hero-copy"><span className="hero-kicker"><span/> Trending album</span><h1>{hero?.title || "Find your next favorite."}</h1><p>{hero?.artist?.name || "Fresh music, popular tracks and albums."}</p><NavLink className="primary-button" to={hero ? `/player/albums/${hero.id}` : "/player/albums"}>Explore album <ArrowRight size={19}/></NavLink></div>
      <div className="hero-art"><Cover item={hero} kind="album"/><span className="hero-orbit"/></div>
    </div>
    <Shelf title="Trending albums" kind="album" items={chart?.albums?.data || []} onSelect={onSelect}/>
    <section className="shelf"><div className="section-heading"><h2>Top tracks</h2><NavLink to="/player/tracks">View all <ArrowRight size={16}/></NavLink></div><TrackList tracks={(chart?.tracks?.data || []).slice(0, 6)} onSelect={onSelect} library={library} selected={selected}/></section>
    <Shelf title="Popular artists" kind="artist" items={chart?.artists?.data || []} onSelect={onSelect}/>
    <Shelf title="Featured playlists" kind="playlist" items={chart?.playlists?.data || []} onSelect={onSelect}/>
  </Status>;
}

const pageNames = { track: "Top tracks", album: "Trending albums", artist: "Popular artists", playlist: "Playlists" };
function Browse({ kind, onSelect, library, selected }) {
  const state = useCatalog("chart");
  const items = state.data?.[`${kind}s`]?.data || [];
  return <><h1 className="page-heading">{pageNames[kind]}</h1><Status state={state} empty={!items.length}>{kind === "track" ? <TrackList tracks={items} onSelect={onSelect} library={library} selected={selected}/> : <div className="cards-grid">{items.map(item => <Card key={item.id} item={item} kind={kind} onSelect={onSelect}/>)}</div>}</Status></>;
}

function Detail({ kind, onSelect, library, selected }) {
  const { id } = useParams();
  const state = useCatalog(kind, { id });
  const data = state.data;
  const tracks = kind === "artist" ? data?.data || [] : (data?.tracks?.data || []).map(track => kind === "album" ? { ...track, album: track.album || { id: data.id, title: data.title, cover_medium: data.cover_medium, cover_small: data.cover_small } } : track);
  const item = kind === "artist" ? tracks[0]?.artist : data;
  return <Status state={state} empty={!item} emptyMessage="This item is not available.">
    <div className="detail-hero"><Cover item={item} kind={kind}/><div><span className="eyebrow">{kind.toUpperCase()}</span><h1>{item?.title || item?.name}</h1><p>{item?.artist?.name || item?.creator?.name || (kind === "artist" ? "Top tracks" : "")} · {tracks.length} tracks</p>{tracks.length > 0 && <button className="primary-button" onClick={() => onSelect(tracks[0], tracks)}><Headphones size={19}/> Select first track</button>}</div></div>
    <h2 className="detail-title">Tracks</h2><Status empty={!tracks.length} emptyMessage="No tracks are available."><TrackList tracks={tracks} onSelect={onSelect} library={library} selected={selected}/></Status>
  </Status>;
}

function SearchPage({ onSelect, library, selected, onMedia }) {
  const location = useLocation();
  const query = new URLSearchParams(location.search).get("q")?.trim() || "";
  const state = useCatalog(query ? "search" : null, { q: query });
  const tracks = state.data?.data || [];
  const [videos, setVideos] = useState({ items: [], error: "", loading: false });
  useEffect(() => {
    if (!query || query.length > 150) return;
    const controller = new AbortController();
    setVideos({ items: [], error: "", loading: true });
    fetch("/api/youtube?" + new URLSearchParams({q:query}), {signal:controller.signal}).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "YouTube search is unavailable.");
      if (!controller.signal.aborted) setVideos({items:data.items, error:"", loading:false});
    }).catch(error => {if (!controller.signal.aborted) setVideos({items:[],error:error.message,loading:false});});
    return () => controller.abort();
  }, [query]);
  return <><h1 className="page-heading">{query ? `Results for “${query}”` : "Search music"}</h1>
    {query && <section className="shelf"><div className="section-heading"><h2>Play music</h2><button className="button" onClick={() => onMedia("")}>Open Spotify or YouTube link</button></div>
      {videos.loading ? <p role="status">Searching YouTube…</p> : videos.error ? <p className="online-note">{videos.error}</p> : <div className="search-video-grid">{videos.items.map(video => <button className="video-result" key={video.id} onClick={() => onMedia("https://youtu.be/" + video.id)}><div className="video-thumb">{video.thumbnail ? <img src={video.thumbnail} alt="" loading="lazy"/> : <Music2/>}</div><span><strong>{video.title}</strong><small>{video.channel} · YouTube</small></span><Play size={18}/></button>)}</div>}
    </section>}
    <section className="shelf"><h2 className="detail-title">Catalog matches</h2><Status state={state} empty={!tracks.length} emptyMessage={query ? "No matching tracks found." : "Enter a song, album or artist in the search box."}><TrackList tracks={tracks} onSelect={onSelect} library={library} selected={selected}/></Status></section></>;

}

function LibraryPage({ local, library, onSelect, selected }) {
  const tracks = local ? library.localTracks : library.favorites;
  return <><h1 className="page-heading">{local ? "Local audio" : "Liked tracks"}</h1>
    {local && <div className="upload-card"><FolderOpen size={32}/><div><h2>Play your own music</h2><p>Choose audio files from your device. They stay on your device and are never uploaded.</p></div><label className="primary-button"><Upload size={19}/> Add audio<input type="file" multiple accept="audio/*,.mp3,.wav,.ogg,.flac,.aac,.m4a,.opus" onChange={e => { library.addFiles(e.target.files); e.target.value = ""; }}/></label></div>}
    <Status empty={!tracks.length} emptyMessage={local ? "No local audio files added." : "Like a track to save it here."}><TrackList tracks={tracks} onSelect={onSelect} library={library} selected={selected}/></Status></>;
}

function Player({ selected, queue, select, library, onOnline, onlineOpen }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [error, setError] = useState("");
  const index = queue.findIndex(track => track.id === selected?.id);
  const local = Boolean(selected?.local);
  const links = providerLinks(selected);
  useEffect(() => { if (onlineOpen) audioRef.current?.pause(); }, [onlineOpen]);
  const next = direction => { const track = queue[index + direction]; if (index >= 0 && track) select(track, queue); };
  useEffect(() => {
    setTime(0); setLength(0); setPlaying(false); setError("");
    const audio = audioRef.current;
    if (audio && local) { audio.volume = volume; audio.play().catch(() => setError("Press play to start your audio.")); }
  }, [selected?.id, local]);
  useEffect(() => { if (audioRef.current) audioRef.current.volume = volume; }, [volume]);
  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) { setError(""); audio.play().catch(() => setError("This audio could not be played.")); }
    else audio.pause();
  }
  return <footer className="player">
    <div className="player-track"><Cover item={selected}/><div className="player-track-text"><strong>{selected ? trackTitle(selected) : "Choose something to listen to"}</strong><small>{selected ? trackArtist(selected) : "Music discovery"}</small></div>{selected && !local && <button className={`icon-button like-button ${library.isFavorite(selected) ? "liked" : ""}`} aria-label="Toggle liked track" onClick={() => library.toggleFavorite(selected)}><Heart size={20} fill={library.isFavorite(selected) ? "currentColor" : "none"}/></button>}</div>
    <div className="player-center">
      <div className="player-controls"><button className="icon-button" disabled={index <= 0} onClick={() => next(-1)} aria-label="Previous track"><SkipBack size={20}/></button>
      {local ? <button className="play-button" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause size={22} fill="currentColor"/> : <Play size={22} fill="currentColor"/>}</button> : selected ? <button className="listen-button" onClick={() => onOnline(selected)}><Play size={18}/> Play in app</button> : <button className="listen-button" onClick={() => onOnline()}><Headphones size={18}/> Play online</button>}
      <button className="icon-button" disabled={index < 0 || index >= queue.length - 1} onClick={() => next(1)} aria-label="Next track"><SkipForward size={20}/></button></div>
      {local && <div className="progress"><span>{duration(time)}</span><input aria-label="Seek" type="range" min="0" max={length || 1} step="0.1" value={time} onChange={e => { audioRef.current.currentTime = Number(e.target.value); setTime(Number(e.target.value)); }}/><span>{duration(length)}</span></div>}
      {error && <span className="player-error" role="status">{error}</span>}
    </div>
    <div className="player-right">{local ? <><Volume2 size={19}/><input aria-label="Volume" type="range" min="0" max="1" step=".01" value={volume} onChange={e => setVolume(Number(e.target.value))}/></> : selected ? <a className="spotify-link" href={links.deezer} target="_blank" rel="noopener noreferrer">Deezer <ExternalLink size={14}/></a> : <NavLink className="spotify-link" to="/player/local">Local audio <ArrowDownToLine size={16}/></NavLink>}</div>
    {local && <audio key={selected.id} ref={audioRef} src={selected.url} preload="metadata" onTimeUpdate={e => setTime(e.currentTarget.currentTime)} onLoadedMetadata={e => setLength(e.currentTarget.duration)} onPlay={() => { setPlaying(true); setError(""); }} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); next(1); }} onError={() => setError("This file format could not be played.")}/>}
  </footer>;
}

function Shell() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [queue, setQueue] = useState([]);
  const [online, setOnline] = useState(null);
  function openOnline(track) { setOnline({ query: track ? trackTitle(track) + " " + trackArtist(track) : "" }); }
  const library = useLibrary();
  const location = useLocation();
  const main = useRef();
  useEffect(() => { main.current?.scrollTo(0, 0); setOpen(false); }, [location.pathname, location.search]);
  function select(track, tracks) { setSelected(track); setQueue(tracks); if (!track.local) openOnline(track); }
  function openMedia(link) { try { setOnline({ query: link, media: parseMediaLink(link) }); } catch { setOnline({query:link}); } }
  const props = { onSelect: select, library, selected, onMedia: openMedia };
  return <div className="app-shell">
    <Sidebar open={open} onClose={() => setOpen(false)} favorites={library.favorites.length} onOnline={openOnline}/>
    <div className="workspace"><Header onMenu={() => setOpen(true)} onMedia={openMedia}/><main className="content" ref={main}>
      <Switch>
        <Route exact path="/player/discover"><Discover {...props}/></Route>
        <Route exact path="/player/search"><SearchPage {...props}/></Route>
        <Route exact path="/player/favorites"><LibraryPage {...props}/></Route>
        <Route exact path="/player/local"><LibraryPage local {...props}/></Route>
        {["album", "artist", "playlist"].map(kind => <Route exact key={kind} path={`/player/${kind}s/:id`}><Detail kind={kind} {...props}/></Route>)}
        {["track", "album", "artist", "playlist"].map(kind => <Route exact key={kind} path={`/player/${kind}s`}><Browse kind={kind} {...props}/></Route>)}
        <Redirect to="/player/discover"/>
      </Switch>
    </main></div>
    <Player selected={selected} queue={queue} select={select} library={library} onOnline={openOnline} onlineOpen={Boolean(online)}/>
    {online && <OnlinePlayer initialQuery={online.query} initialMedia={online.media} onClose={() => setOnline(null)}/>}
  </div>;
}

export default function App() { return <BrowserRouter><Shell/></BrowserRouter>; }
