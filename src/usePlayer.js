import {useEffect,useRef,useState} from "react";
import {nextIndex,playbackUrl} from "./api.js";
export function usePlayer(){
  const audio=useRef(null);
  const active=useRef(null);
  const [queue,setQueue]=useState([]);
  const [current,setCurrent]=useState(null);
  const [playing,setPlaying]=useState(false);
  const [loading,setLoading]=useState(false);
  const [position,setPosition]=useState(0);
  const [duration,setDuration]=useState(0);
  const [volume,setVolume]=useState(.8);
  const [repeat,setRepeat]=useState("off");
  const [shuffle,setShuffle]=useState(false);
  const [error,setError]=useState("");
  const index=queue.findIndex(x=>x.id===current?.id);
  useEffect(()=>{if(audio.current)audio.current.volume=volume;},[volume]);
  function start(track,tracks){
    if(!track||!audio.current)return;
    const element=audio.current;
    try{
      const url=playbackUrl(track,import.meta.env.VITE_AUDIUS_API_KEY||"");
      active.current=track.id;
      setCurrent(track);setQueue(tracks?.length?tracks:[track]);setPosition(0);setDuration(0);setPlaying(false);setLoading(true);setError("");
      element.pause();element.src=url;element.volume=volume;element.play().catch(err=>{if(active.current!==track.id||err.name==="AbortError")return;setLoading(false);setError(err.name==="NotAllowedError"?"Press play to start listening.":"This track is unavailable. Try another song.");});
    }catch(err){setError(err.message);setLoading(false);}
  }
  function toggle(){
    const element=audio.current;if(!current||!element)return;
    if(element.paused){setError("");element.play().catch(()=>setError("Unable to play this track."));}else element.pause();
  }
  function skip(direction=1){
    if(!current)return;
    if(direction===-1&&audio.current?.currentTime>3){seek(0);return;}
    const next=nextIndex(queue.length,index,repeat,shuffle,direction);
    if(next>=0)start(queue[next],queue);
  }
  function ended(){
    setPlaying(false);setLoading(false);
    if(repeat==="one"&&audio.current){audio.current.currentTime=0;audio.current.play().catch(()=>setError("Unable to repeat track."));return;}
    skip(1);
  }
  function seek(value){if(!audio.current||!Number.isFinite(audio.current.duration))return;audio.current.currentTime=Math.max(0,Math.min(Number(value),audio.current.duration));setPosition(audio.current.currentTime);}
  const enqueue=track=>setQueue(items=>items.some(x=>x.id===track.id)?items:[...items,track]);
  const remove=id=>setQueue(items=>items.filter(t=>t.id!==id||t.id===current?.id));
  function cycleRepeat(){setRepeat(r=>r==="off"?"all":r==="all"?"one":"off");}
  useEffect(()=>{
    if(!("mediaSession" in navigator))return;
    const ms=navigator.mediaSession;
    try{
      if(current&&"MediaMetadata" in window)ms.metadata=new MediaMetadata({title:current.title,artist:current.artist,artwork:current.artwork?[{src:current.artwork}]:[]});
      ms.playbackState=playing?"playing":"paused";
      const actions={play:()=>{if(audio.current?.paused)toggle();},pause:()=>audio.current?.pause(),previoustrack:()=>skip(-1),nexttrack:()=>skip(1),seekto:e=>seek(e.seekTime),seekbackward:e=>seek((audio.current?.currentTime||0)-(e.seekOffset||10)),seekforward:e=>seek((audio.current?.currentTime||0)+(e.seekOffset||10))};
      Object.entries(actions).forEach(([k,v])=>{try{ms.setActionHandler(k,v);}catch{}});
    }catch{}
    return()=>{["play","pause","previoustrack","nexttrack","seekto","seekbackward","seekforward"].forEach(k=>{try{ms.setActionHandler(k,null);}catch{}});};
  },[current,playing,queue,repeat,shuffle]);
  return {audio,queue,current,playing,loading,position,duration,volume,repeat,shuffle,error,index,start,toggle,skip,seek,enqueue,remove,cycleRepeat,setShuffle,setVolume,
    events:{onTimeUpdate:e=>setPosition(e.currentTarget.currentTime),onLoadedMetadata:e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0),
      onPlay:()=>{setPlaying(true);setLoading(false);},onPlaying:()=>{setLoading(false);setError("");},onWaiting:()=>setLoading(true),onPause:()=>{setPlaying(false);setLoading(false);},onEnded:ended,onError:()=>{setPlaying(false);setLoading(false);if(active.current)setError("This track cannot be played right now. Try another.");}}};
}
