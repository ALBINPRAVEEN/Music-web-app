import React,{useEffect,useRef,useState} from "react";
import {BrowserRouter,NavLink,Redirect,Route,Switch,useHistory,useLocation,useParams} from "react-router-dom";
import {AudioLines,ArrowRight,ChevronLeft,ChevronRight,Disc3,ExternalLink,Heart,Home,ListMusic,Menu,Music2,Pause,Play,Plus,Repeat,Repeat1,Search,Shuffle,SkipBack,SkipForward,Trash2,UserRound,Volume2,X,Headphones,Radio,PanelRightOpen,LoaderCircle} from "lucide-react";
import {formatTime,genres} from "./api";
import {useCatalog} from "./useCatalog";
import {usePlayer} from "./usePlayer";
import {useLibrary} from "./useLibrary";
import "./styles.css";
function Cover({item,className=""}){
  const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[item?.artwork]);
  return <div className={"cover "+className}>{item?.artwork&&!failed?<img src={item.artwork} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<Music2 size={26} aria-hidden="true"/>}</div>;
}
const nav=[["/player/discover","Discover",Home],["/player/trending","Trending",AudioLines],["/player/playlists","Collections",Disc3]];
function Sidebar({open,onClose,library,queueOpen,toggleQueue}){
  return <>{open&&<button className="scrim" aria-label="Close menu" onClick={onClose}/>}<aside className={"sidebar "+(open?"sidebar-open":"")}>
  <NavLink className="brand" to="/player/discover" onClick={onClose}><span className="brand-mark"><AudioLines size={26}/></span><span>Alby<span className="brand-accent">.</span><small>MUSIC</small></span></NavLink>
  <button className="mobile-close icon-button" onClick={onClose} aria-label="Close menu"><X/></button>
  <div className="nav-label">EXPLORE</div><nav className="nav-list">{nav.map(([to,label,Icon])=><NavLink exact to={to} key={to} onClick={onClose}><Icon size={19}/>{label}</NavLink>)}<a href="https://open.spotify.com/" target="_blank" rel="noopener noreferrer" aria-label="Open Spotify (opens in a new tab)" onClick={onClose}><Headphones size={19} style={{color:"#78dca0"}} aria-hidden="true"/><span>Open Spotify</span><ExternalLink size={14} style={{marginLeft:"auto"}} aria-hidden="true"/></a></nav>
  <div className="nav-label">YOUR LIBRARY</div><nav className="nav-list"><NavLink to="/player/favorites" onClick={onClose}><Heart size={19}/> Liked tracks <small>{library.favorites.length||""}</small></NavLink><NavLink to="/player/library" exact onClick={onClose}><ListMusic size={19}/> My playlists</NavLink>{library.lists.map(list=><NavLink key={list.id} to={"/player/library/"+list.id} onClick={onClose}><Music2 size={17}/><span className="ellipsis">{list.name}</span></NavLink>)}</nav>
  <div className="sidebar-bottom"><Radio size={22}/><div><strong>Powered by Audius</strong><span>Artist-authorized public catalog</span></div></div>
  <div className="sidebar-policy"><a href="https://redirect.audius.co/documents/ApiTerms.pdf" target="_blank" rel="noopener noreferrer">API terms</a><a href="https://audius.co/privacy" target="_blank" rel="noopener noreferrer">Privacy</a></div>
  </aside></>;
}
function Header({onMenu,toggleQueue,queueOpen}){
  const history=useHistory(),location=useLocation();
  const [query,setQuery]=useState(new URLSearchParams(location.search).get("q")||"");
  useEffect(()=>{if(location.pathname==="/player/search")setQuery(new URLSearchParams(location.search).get("q")||"");},[location]);
  return <header className="topbar"><button className="icon-button mobile-menu" onClick={onMenu} aria-label="Open menu"><Menu/></button>
  <div className="history-controls"><button className="icon-button" aria-label="Go back" onClick={()=>history.goBack()}><ChevronLeft/></button><button className="icon-button" aria-label="Go forward" onClick={()=>history.goForward()}><ChevronRight/></button></div>
  <form role="search" className="search-box" onSubmit={e=>{e.preventDefault();if(query.trim())history.push("/player/search?q="+encodeURIComponent(query.trim()));}}><Search size={19}/><input aria-label="Search music" placeholder="Search tracks and artists" maxLength={150} value={query} onChange={e=>setQuery(e.target.value)}/><button aria-label="Submit search">Search</button></form>
  <button className={"library-shortcut "+(queueOpen?"active-control":"")} aria-label="Queue" onClick={toggleQueue} aria-expanded={queueOpen}><PanelRightOpen size={18}/><span>Queue</span></button></header>;
}
function Status({state,empty,children}){
  if(state?.loading)return <div className="status-panel" role="status"><span className="spinner"/> Loading music…</div>;
  if(state?.error)return <div className="status-panel" role="alert"><strong>Couldn’t load music</strong><p>{state.error}</p><button className="button" onClick={state.retry}>Try again</button></div>;
  if(empty)return <div className="status-panel"><Music2 size={30}/><p>No public tracks available here yet.</p></div>;
  return children;
}
function TrackList({tracks,player,library,remove}){
  return <div className="track-list">{tracks.map((track,i)=><div className={"track-row "+(player.current?.id===track.id?"selected-row":"")} key={track.id}>
  <span className="track-index">{String(i+1).padStart(2,"0")}</span>
  <button className="track-main" onClick={()=>player.start(track,tracks)} aria-label={"Play "+track.title}><Cover item={track}/><span><strong>{track.title}</strong><small>{track.artist}</small></span></button>
  <span className="track-album">{track.genre||"Audius"}</span>
  <button className={"icon-button like-button "+(library.liked(track)?"liked":"")} onClick={()=>library.toggle(track)} aria-label={(library.liked(track)?"Unlike ":"Like ")+track.title}><Heart size={18} fill={library.liked(track)?"currentColor":"none"}/></button>
  <span className="track-duration">{formatTime(track.duration)}</span>
  <div className="track-actions"><button className="icon-button" onClick={()=>player.enqueue(track)} aria-label={"Add "+track.title+" to queue"}><ListMusic size={18}/></button>{remove&&<button className="icon-button" onClick={()=>remove(track.id)} aria-label={"Remove "+track.title}><Trash2 size={17}/></button>}
  {library.lists.length>0&&<select className="list-picker" aria-label={"Add "+track.title+" to playlist"} value="" onChange={e=>{if(e.target.value)library.add(e.target.value,track);}}><option value="">＋ Playlist</option>{library.lists.map(list=><option value={list.id} key={list.id}>{list.name}</option>)}</select>}</div>
  </div>)}</div>;
}
function TrackCard({track,tracks,player}){
  return <button className="music-card" onClick={()=>player.start(track,tracks)} aria-label={"Play "+track.title}><div className="card-art"><Cover item={track}/><span className="card-action"><Play size={20} fill="currentColor"/></span></div><strong>{track.title}</strong><span>{track.artist}</span></button>;
}
function CollectionCard({item}){return <NavLink className="music-card" to={"/player/collection/"+item.id}><div className="card-art"><Cover item={item}/><span className="card-action"><ArrowRight size={20}/></span></div><strong>{item.title}</strong><span>{item.artist} · {item.count} tracks</span></NavLink>;}
function Discover({player,library}){
  const state=useCatalog("trending"),collections=useCatalog("playlists");const tracks=state.data?.items||[],lists=collections.data?.items||[],featured=tracks[0];
  return <><section className="hero"><div className="hero-copy"><span className="hero-kicker"><span/> THE OPEN MUSIC CATALOG</span><h1>Find your next<br/>favorite sound.</h1><p>Explore independent artists, discover new tracks, and listen right here.</p><div className="hero-actions">{featured?<button className="primary-button" onClick={()=>player.start(featured,tracks)}><Play size={19} fill="currentColor"/> Play trending</button>:<NavLink className="primary-button" to="/player/trending">Explore tracks <ArrowRight size={18}/></NavLink>}<NavLink className="button" to="/player/playlists">Browse collections</NavLink></div></div><div className="hero-art"><Cover item={featured}/><span className="hero-orbit"/></div></section>
  <section className="shelf"><div className="section-heading"><h2>Trending now</h2><NavLink to="/player/trending">View all <ArrowRight size={16}/></NavLink></div><Status state={state} empty={!tracks.length}><div className="cards-grid shelf-grid">{tracks.slice(0,6).map(track=><TrackCard key={track.id} track={track} tracks={tracks} player={player}/>)}</div></Status></section>
  <section className="shelf"><div className="section-heading"><h2>Fresh playlists & albums</h2><NavLink to="/player/playlists">View all <ArrowRight size={16}/></NavLink></div><Status state={collections} empty={!lists.length}><div className="cards-grid shelf-grid">{lists.slice(0,6).map(item=><CollectionCard key={item.id} item={item}/>)}</div></Status></section>
  <section className="shelf"><div className="section-heading"><h2>Popular tracks</h2></div><Status state={state} empty={!tracks.length}><TrackList tracks={tracks.slice(0,10)} player={player} library={library}/></Status></section></>;
}
function Browse({player,library}){
  const [genre,setGenre]=useState("All genres"),[page,setPage]=useState(0);
  const state=useCatalog("trending",{genre,offset:page*30});const tracks=state.data?.items||[];
  return <><h1 className="page-heading">Trending music</h1><div className="genre-filters">{genres.map(g=><button key={g} className={g===genre?"selected-genre":""} onClick={()=>{setPage(0);setGenre(g);}}>{g}</button>)}</div>
  <Status state={state} empty={!tracks.length}><TrackList tracks={tracks} player={player} library={library}/></Status><div className="pagination"><button className="button" disabled={page===0} onClick={()=>setPage(v=>v-1)}>Previous</button><span>Page {page+1}</span><button className="button" disabled={!state.data?.hasMore} onClick={()=>setPage(v=>v+1)}>Next</button></div></>;
}
function SearchPage({player,library}){
  const location=useLocation(),q=new URLSearchParams(location.search).get("q")?.trim()||"";
  const [page,setPage]=useState(0);useEffect(()=>setPage(0),[q]);const state=useCatalog(q?"search":null,{q,offset:page*30});
  const tracks=state.data?.items||[];
  return <><h1 className="page-heading">{q?`Search: ${q}`:"Search music"}</h1><p className="muted">Publicly playable tracks from Audius</p><Status state={state} empty={!tracks.length}><TrackList tracks={tracks} player={player} library={library}/></Status><div className="pagination"><button className="button" disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page+1}</span><button className="button" disabled={!state.data?.hasMore} onClick={()=>setPage(p=>p+1)}>Next</button></div></>;
}
function Collections(){const state=useCatalog("playlists"),items=state.data?.items||[];return <><h1 className="page-heading">Discover collections</h1><Status state={state} empty={!items.length}><div className="cards-grid">{items.map(item=><CollectionCard key={item.id} item={item}/>)}</div></Status></>;}
function CollectionDetail({player,library,artist=false}){
  const {id}=useParams();const state=useCatalog(artist?"artist":"playlist",{id});const tracks=state.data?.items||[];
  return <><div className="detail-hero"><Cover item={tracks[0]}/><div><span className="eyebrow">{artist?"ARTIST":"COLLECTION"}</span><h1>{artist?(tracks[0]?.artist||"Artist tracks"):"Explore this collection"}</h1><p>{tracks.length} playable tracks</p>{tracks.length>0&&<button className="primary-button" onClick={()=>player.start(tracks[0],tracks)}><Play size={18}/> Play all</button>}</div></div><Status state={state} empty={!tracks.length}><TrackList tracks={tracks} player={player} library={library}/></Status></>;
}
function Library({player,library,favorites=false}){
  const {id}=useParams(),list=library.lists.find(x=>x.id===id),history=useHistory();const [name,setName]=useState("");
  const tracks=favorites?library.favorites:list?.tracks||[];
  if(favorites||id)return <><div className="section-heading"><h1 className="page-heading">{favorites?"Liked tracks":list?.name||"Playlist not found"}</h1>{list&&<button className="button" onClick={()=>{library.deleteList(list.id);history.push("/player/library");}}><Trash2 size={16}/> Delete playlist</button>}</div><p className="muted">Your library is saved for this browser tab’s session.</p>{tracks.length>0&&<button className="primary-button library-play" onClick={()=>player.start(tracks[0],tracks)}><Play size={18}/> Play all</button>}<Status empty={!tracks.length}><TrackList tracks={tracks} player={player} library={library} remove={list?id=>library.remove(list.id,id):null}/></Status></>;
  return <><h1 className="page-heading">My playlists</h1><form className="create-list" onSubmit={e=>{e.preventDefault();library.create(name);setName("");}}><input aria-label="Playlist name" placeholder="New playlist name" value={name} onChange={e=>setName(e.target.value)} maxLength={70} required/><button className="primary-button"><Plus size={18}/> Create playlist</button></form><p className="muted">Create your own collections, then add tracks from the playlist selector beside each song.</p><div className="cards-grid shelf">{library.lists.map(item=><NavLink className="music-card" key={item.id} to={"/player/library/"+item.id}><Cover item={item.tracks[0]}/><strong>{item.name}</strong><span>{item.tracks.length} tracks</span></NavLink>)}</div></>;
}
function Queue({player,close}){
  return <aside className="queue-panel" aria-label="Playback queue"><div className="section-heading"><h2>Play queue</h2><button className="icon-button" onClick={close} aria-label="Close queue"><X size={20}/></button></div>
  {player.current&&<div className="queue-now"><Cover item={player.current}/><strong>{player.current.title}</strong><span>{player.current.artist}</span><small>Now playing · Audius</small></div>}
  <h3>Up next</h3>{!player.queue.length&&<p className="muted">Choose music to start a queue.</p>}
  <div className="queue-items">{player.queue.map(track=><div key={track.id} className={"queue-row "+(track.id===player.current?.id?"queue-active":"")}><button onClick={()=>player.start(track,player.queue)}><Cover item={track}/><span><strong>{track.title}</strong><small>{track.artist}</small></span></button><button className="icon-button" disabled={track.id===player.current?.id} onClick={()=>player.remove(track.id)} aria-label={"Remove "+track.title+" from queue"}><X size={16}/></button></div>)}</div></aside>;
}
function Player({player,library,toggleQueue}){
  const track=player.current,RepeatIcon=player.repeat==="one"?Repeat1:Repeat;
  return <footer className="player"><div className="player-track"><Cover item={track}/><div className="player-track-text"><strong>{track?.title||"Nothing playing"}</strong>{track?.artistId?<NavLink className="player-artist" to={"/player/artist/"+track.artistId}>{track.artist}</NavLink>:<small>{track?.artist||"Choose a track to listen"}</small>}{track?.source&&<a href={track.source} target="_blank" rel="noopener noreferrer" className="player-source">Audius <ExternalLink size={10}/></a>}</div>{track&&<button className={"icon-button "+(library.liked(track)?"liked":"")} onClick={()=>library.toggle(track)} aria-label="Toggle liked track"><Heart size={19} fill={library.liked(track)?"currentColor":"none"}/></button>}</div>
  <div className="player-center"><div className="player-controls"><button className={"icon-button optional-control "+(player.shuffle?"active-control":"")} aria-label="Shuffle" aria-pressed={player.shuffle} onClick={()=>player.setShuffle(v=>!v)}><Shuffle size={18}/></button><button className="icon-button" disabled={!track} onClick={()=>player.skip(-1)} aria-label="Previous track"><SkipBack size={19}/></button><button className="play-button" aria-label={player.playing?"Pause":"Play"} disabled={!track} onClick={player.toggle}>{player.loading?<LoaderCircle className="spin" size={23}/>:player.playing?<Pause size={23} fill="currentColor"/>:<Play size={23} fill="currentColor"/>}</button><button className="icon-button" disabled={!track} onClick={()=>player.skip(1)} aria-label="Next track"><SkipForward size={19}/></button><button className={"icon-button optional-control "+(player.repeat!=="off"?"active-control":"")} aria-label={"Repeat "+player.repeat} onClick={player.cycleRepeat}><RepeatIcon size={18}/></button></div>
  <div className="progress"><span>{formatTime(player.position)}</span><input aria-label="Seek" disabled={!player.duration} type="range" min={0} max={player.duration||1} step=".1" value={Math.min(player.position,player.duration||1)} onChange={e=>player.seek(e.target.value)}/><span>{formatTime(player.duration)}</span></div>{player.error&&<p className="player-error" role="alert">{player.error}</p>}</div>
  <div className="player-right"><Volume2 size={18}/><input aria-label="Volume" type="range" min="0" max="1" step=".01" value={player.volume} onChange={e=>player.setVolume(Number(e.target.value))}/><button className="icon-button" onClick={toggleQueue} aria-label="Show queue"><ListMusic size={21}/></button></div>
  <audio ref={player.audio} preload="none" {...player.events}/></footer>;
}
function Shell(){
  const library=useLibrary(),player=usePlayer(),[menu,setMenu]=useState(false),[queueOpen,setQueueOpen]=useState(false);
  const main=useRef(null),location=useLocation();useEffect(()=>{main.current?.scrollTo(0,0);setMenu(false);},[location]);
  const props={player,library},toggleQueue=()=>setQueueOpen(v=>!v);
  return <div className={"app-shell "+(queueOpen?"queue-open":"")}><Sidebar open={menu} onClose={()=>setMenu(false)} library={library}/><div className="workspace"><Header onMenu={()=>setMenu(true)} toggleQueue={toggleQueue} queueOpen={queueOpen}/><main className="content" ref={main}><Switch>
  <Route exact path="/player/discover"><Discover {...props}/></Route><Route exact path="/player/trending"><Browse {...props}/></Route><Route exact path="/player/search"><SearchPage {...props}/></Route><Route exact path="/player/playlists"><Collections/></Route><Route exact path="/player/collection/:id"><CollectionDetail {...props}/></Route><Route exact path="/player/artist/:id"><CollectionDetail {...props} artist/></Route><Route exact path="/player/favorites"><Library {...props} favorites/></Route><Route exact path="/player/library/:id"><Library {...props}/></Route><Route exact path="/player/library"><Library {...props}/></Route><Redirect to="/player/discover"/></Switch></main></div>
  {queueOpen&&<Queue player={player} close={()=>setQueueOpen(false)}/>}<Player {...props} toggleQueue={toggleQueue}/></div>;
}
export default function App(){return <BrowserRouter><Shell/></BrowserRouter>;}
