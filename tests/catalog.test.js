import test from "node:test";
import assert from "node:assert/strict";
import {publicTrack, normalizeTrack, normalizePlaylist, buildCatalogUrl,getCatalog} from "../server/catalog.js";
import {playbackUrl,formatTime,nextIndex} from "../src/api.js";
const publicFixture={id:"Test001",title:"Fixture Test",duration:120,user:{id:"Artist1",name:"Fixture Artist"},is_streamable:true,is_stream_gated:false,access:{stream:true},is_available:true,permalink:"/fixture/test",artwork:{"480x480":"https://example.test/art.jpg"},stream:"https://example.test/not-allowed.mp3"};
test("only explicitly public playable tracks pass; access restrictions fail closed",()=>{
 assert(publicTrack(publicFixture));
 for(const flags of [{is_stream_gated:true},{is_streamable:false},{access:{stream:false}},{access:undefined},{is_unlisted:true},{is_available:false},{is_delete:true},{is_scheduled_release:true},{allowed_api_keys:["not-ours"]},{access_authorities:["authority"]},{id:"../bad"}])assert.equal(publicTrack({...publicFixture,...flags}),false);
});
test("metadata normalization does not expose stream, storage CID, or download URL",()=>{
 const t=normalizeTrack(publicFixture);assert.equal(t.title,"Fixture Test");assert.equal(t.source,"https://audius.co/fixture/test");assert.equal(t.provider,"audius");assert.equal(t.stream,undefined);assert.equal(normalizeTrack({...publicFixture,is_stream_gated:true}),null);
 assert.equal(normalizePlaylist({id:"abc123",is_private:true}),null);
});
test("metadata API endpoints validate and encode all input",()=>{
 const u=buildCatalogUrl({operation:"search",q:"house & jazz",offset:"0"});
 assert.equal(u.origin,"https://api.audius.co");assert.equal(u.pathname,"/v1/tracks/search");assert.equal(u.searchParams.get("query"),"house & jazz");
 for(const p of [{operation:"search",q:""},{operation:"trending",genre:"bad"},{operation:"artist",id:"../bad"},{operation:"search",q:"ok",offset:"-1"},{operation:"download"}])assert.throws(()=>buildCatalogUrl(p));
});
test("catalog maps public results, no audio request, no arbitrary URL",async()=>{
 const data=await getCatalog({operation:"trending"},{fetcher:async url=>{assert.equal(url.pathname,"/v1/tracks/trending");return new Response(JSON.stringify({data:[publicFixture,{...publicFixture,id:"hidden01",access:{stream:false}}]}),{headers:{"content-type":"application/json"}});}});
 assert.equal(data.items.length,1);assert.equal(data.items[0].id,"Test001");
});
test("native playback targets the official endpoint only, preserves play reporting and gates",()=>{
 const p=playbackUrl(normalizeTrack(publicFixture)); const url=new URL(p);
 assert.equal(url.origin,"https://api.audius.co");assert.equal(url.pathname,"/v1/tracks/Test001/stream");assert.equal(url.searchParams.get("app_name"),"AlbyMusic");assert(!url.searchParams.has("skip_play_count"));
 assert.throws(()=>playbackUrl({provider:"audius",playable:false,id:"Test001"}));assert.throws(()=>playbackUrl({provider:"unknown",playable:true,id:"Test001"}));
});
test("queue supports repeat, shuffle and bounded previous/next",()=>{
 assert.equal(nextIndex(3,2,"off",false),-1);assert.equal(nextIndex(3,2,"all",false),0);assert.equal(nextIndex(3,0,"all",false,-1),2);assert.notEqual(nextIndex(3,1,"off",true,1,()=>0.3),1);assert.equal(formatTime(125.9),"2:05");
});
