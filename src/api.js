export const genres=["All genres","Electronic","Hip-Hop/Rap","Pop","Rock","House","Ambient","Jazz","Classical","R&B/Soul","Latin"];
const ID=/^[A-Za-z0-9_-]{3,64}$/;
export async function catalog(operation,params={},signal){
  const response=await fetch("/api/catalog?"+new URLSearchParams({operation,...params}),{signal});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||"Could not load music.");
  if(!Array.isArray(data.items))throw new Error("Unexpected catalog response.");
  return data;
}
// An official endpoint, not an extracted, rehosted or proxied audio URL.
// Called only by the browser on a listener's explicit play selection or queue continuation.
export function playbackUrl(track,key=""){
  if(track?.provider!=="audius"||track.playable!==true||!ID.test(track.id||""))throw new Error("This track is not available for public playback.");
  const url=new URL("https://api.audius.co/v1/tracks/"+track.id+"/stream");
  url.searchParams.set("app_name","AlbyMusic");
  if(key)url.searchParams.set("api_key",key);
  return url.href;
}
export function formatTime(seconds){
  const n=Math.max(0,Math.floor(Number(seconds)||0));
  return `${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`;
}
export function nextIndex(length,index,repeat,shuffle,direction=1,random=Math.random){
  if(length<=0)return -1;
  if(shuffle&&length>1){const shift=1+Math.floor(random()*(length-1));return (index+shift)%length;}
  const next=index+direction;
  if(next>=0&&next<length)return next;
  return repeat==="all"?(next<0?length-1:0):-1;
}
