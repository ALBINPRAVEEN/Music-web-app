// Metadata only: audio is streamed directly by the listener's browser using the official Audius API.
const BASE = "https://api.audius.co/v1";
const ID = /^[A-Za-z0-9_-]{3,64}$/;
export const genres = ["All genres","Electronic","Hip-Hop/Rap","Pop","Rock","House","Ambient","Jazz","Classical","R&B/Soul","Latin"];
const text = (v, n=240) => typeof v === "string" ? v.slice(0,n) : "";
const number = v => Number.isFinite(v) && v >= 0 ? v : 0;
class CatalogError extends Error { constructor(status, message) { super(message); this.status=status; } }
function safeImage(value) {
  try {const u=new URL(value); return u.protocol==="https:"&&!u.username&&!u.password&&!u.port ? u.href:"";} catch{return "";}
}
function sourceLink(path) {
  try {
    const u = new URL(path, "https://audius.co");
    return u.protocol === "https:" && ["audius.co","www.audius.co"].includes(u.hostname) && !u.username && !u.password && !u.port && u.pathname !== "/" ? u.href : "";
  } catch {return "";}
}
export function publicTrack(track) {
  // Fail closed: never present a restricted, hidden, unavailable, or gated recording as playable.
  return Boolean(track && ID.test(track.id || "") && track.is_streamable === true &&
    track.access?.stream === true && track.is_stream_gated !== true && track.is_unlisted !== true &&
    track.is_available !== false && track.is_delete !== true && track.is_scheduled_release !== true &&
    (!Array.isArray(track.allowed_api_keys) || track.allowed_api_keys.length === 0) &&
    (!Array.isArray(track.access_authorities) || track.access_authorities.length === 0));
}
export function normalizeTrack(track) {
  if (!publicTrack(track)) return null;
  return {
    id:track.id,title:text(track.title)||"Untitled track",artist:text(track.user?.name)||"Unknown artist",
    artistId:ID.test(track.user?.id||"")?track.user.id:"", genre:text(track.genre,80), duration:number(track.duration),
    artwork:safeImage(track.artwork?.["480x480"]||track.artwork?.["150x150"]||track.artwork?.["1000x1000"]),
    source:sourceLink(track.permalink), plays:number(track.play_count), provider:"audius", playable:true
  };
}
export function normalizePlaylist(item) {
  if(!item||!ID.test(item.id||"")||item.is_private===true||item.is_delete===true||item.is_stream_gated===true||item.is_scheduled_release===true)return null;
  return {id:item.id,title:text(item.playlist_name)||"Untitled collection",artist:text(item.user?.name)||"Audius artist",duration:0,
    artwork:safeImage(item.artwork?.["480x480"]||item.artwork?.["150x150"]||item.artwork?.["1000x1000"]),
    source:sourceLink(item.permalink),count:number(item.track_count),kind:item.is_album?"album":"playlist"};
}
export function buildCatalogUrl({operation,q,id,genre,offset},key="") {
  let path;
  const params=new URLSearchParams({app_name:"AlbyMusic",limit:"30"});
  if(key)params.set("api_key",key);
  if(offset!==undefined){if(!/^\d{1,4}$/.test(String(offset))||Number(offset)>3000)throw new CatalogError(400,"Invalid page.");params.set("offset",String(offset));}
  switch(operation){
    case "trending":path="/tracks/trending";params.set("time","week");
      if(genre&&genre!=="All genres"){if(!genres.includes(genre))throw new CatalogError(400,"Unknown genre.");params.set("genre",genre);}break;
    case "search":
      if(typeof q!=="string"||q.trim().length<1||q.trim().length>150)throw new CatalogError(400,"Enter a search between 1 and 150 characters.");
      path="/tracks/search";params.set("query",q.trim());break;
    case "playlists":path="/playlists/trending";params.set("time","week");params.set("limit","18");break;
    case "playlist":
    case "artist":
    case "track":
      if(!ID.test(id||""))throw new CatalogError(400,"Invalid catalog identifier.");
      path=operation==="playlist"?`/playlists/${id}/tracks`:operation==="artist"?`/users/${id}/tracks`:`/tracks/${id}`;break;
    default:throw new CatalogError(400,"Unknown catalog operation.");
  }
  return new URL(BASE+path+"?"+params);
}
export async function getCatalog(params,{fetcher=fetch,key=process.env.AUDIUS_API_KEY||""}={}) {
  const url=buildCatalogUrl(params,key);
  try {
    const response=await fetcher(url,{headers:{Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(12000)});
    if(response.status===429)throw new CatalogError(429,"Audius is rate-limiting requests. Try again shortly.");
    if(!response.ok)throw new CatalogError(502,"Audius catalog is temporarily unavailable.");
    if(!(response.headers.get("content-type")||"").includes("json"))throw new CatalogError(502,"Unexpected catalog response.");
    const data=(await response.json()).data;
    const items=Array.isArray(data)?data:data&&params.operation==="track"?[data]:null;
    if(!items)throw new CatalogError(502,"Unexpected catalog response.");
    return {items:items.map(params.operation==="playlists"?normalizePlaylist:normalizeTrack).filter(Boolean),hasMore:items.length>=30};
  }catch(err){if(err instanceof CatalogError)throw err;throw new CatalogError(502,"Unable to contact Audius. Please retry.");}
}
export async function catalogHandler(req,res){
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  try {
    if(req.method!=="GET"){res.setHeader("Allow","GET");throw new CatalogError(405,"Method not allowed.");}
    const params=Object.fromEntries(new URL(req.url,"http://localhost").searchParams);
    const result=await getCatalog(params);
    res.statusCode=200;res.end(JSON.stringify(result));
  }catch(err){res.statusCode=err.status||500;res.end(JSON.stringify({error:err.status?err.message:"Unexpected catalog error."}));}
}
