import {useEffect,useState} from "react";
const KEY="alby-audius-session-v1";
function initial(){
  try{
    const saved=JSON.parse(sessionStorage.getItem(KEY)||"{}");
    return {favorites:Array.isArray(saved.favorites)?saved.favorites.filter(x=>x?.provider==="audius"&&x.playable):[],lists:Array.isArray(saved.lists)?saved.lists.filter(x=>typeof x?.name==="string"&&Array.isArray(x.tracks)):[]};
  }catch{return {favorites:[],lists:[]};}
}
export function useLibrary(){
  const [state,setState]=useState(initial);
  // Provider metadata is only cached within the browser's current tab session.
  useEffect(()=>{try{sessionStorage.setItem(KEY,JSON.stringify(state));}catch{}},[state]);
  const toggle=track=>setState(s=>({...s,favorites:s.favorites.some(x=>x.id===track.id)?s.favorites.filter(x=>x.id!==track.id):[...s.favorites,track]}));
  const create=name=>{const clean=name.trim().slice(0,70);if(!clean)return;setState(s=>({...s,lists:[...s.lists,{id:crypto.randomUUID(),name:clean,tracks:[]}]}));};
  const add=(id,track)=>setState(s=>({...s,lists:s.lists.map(list=>list.id===id&&!list.tracks.some(t=>t.id===track.id)?{...list,tracks:[...list.tracks,track]}:list)}));
  const remove=(id,trackId)=>setState(s=>({...s,lists:s.lists.map(list=>list.id===id?{...list,tracks:list.tracks.filter(t=>t.id!==trackId)}:list)}));
  const deleteList=id=>setState(s=>({...s,lists:s.lists.filter(l=>l.id!==id)}));
  return {...state,toggle,create,add,remove,deleteList,liked:track=>state.favorites.some(x=>x.id===track?.id)};
}
