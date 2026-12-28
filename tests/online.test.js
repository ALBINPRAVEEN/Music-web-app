import test from "node:test";
import assert from "node:assert/strict";
import { parseMediaLink, embedUrl } from "../src/onlinePlayback.js";
import { buildYouTubeSearch, searchYouTube, youtubeHandler } from "../server/youtube.js";
const fixture = "AbCdEfGhI_j";
const spotifyFixture = "1234567890123456789012";
test("recognized provider URLs create official embeds", () => {
  for (const link of ["https://www.youtube.com/watch?v=" + fixture, "https://youtu.be/" + fixture, "https://music.youtube.com/watch?v=" + fixture, "https://www.youtube.com/shorts/" + fixture]) {
    assert.equal(embedUrl(parseMediaLink(link)), "https://www.youtube-nocookie.com/embed/" + fixture);
  }
  assert.equal(embedUrl(parseMediaLink("https://open.spotify.com/intl-en/track/" + spotifyFixture + "?si=ignored")), "https://open.spotify.com/embed/track/" + spotifyFixture);
});
test("rejects arbitrary hosts, non-HTTPS and malformed media IDs", () => {
  for (const link of ["https://youtube.com.evil.test/watch?v=" + fixture, "https://youtube.com@evil.test/watch?v=" + fixture, "http://youtu.be/" + fixture, "https://youtu.be/short", "https://open.spotify.com/track/invalid", "https://example.com/track/" + spotifyFixture]) assert.throws(() => parseMediaLink(link));
  assert.throws(() => embedUrl({ provider:"youtube", id:"/attacker" }));
});
test("search uses only embeddable syndicated music and validates input", () => {
  const url = buildYouTubeSearch(" Kerala & songs ", "test_token");
  assert.equal(url.origin, "https://www.googleapis.com");
  assert.equal(url.searchParams.get("q"), "Kerala & songs");
  assert.equal(url.searchParams.get("videoCategoryId"), "10");
  assert.equal(url.searchParams.get("videoEmbeddable"), "true");
  assert.equal(url.searchParams.get("videoSyndicated"), "true");
  assert.throws(() => buildYouTubeSearch(" "));
  assert.throws(() => buildYouTubeSearch("music", "../bad"));
});
test("missing key and quota errors are handled", async () => {
  await assert.rejects(searchYouTube({ q:"music" }, {key:""}), {status:503});
  await assert.rejects(searchYouTube({ q:"music" }, {key:"fixture",fetcher:async()=>new Response("",{status:403})}), {status:429});
});
test("YouTube response maps only metadata, keeps secret server-side", async () => {
  const data = await searchYouTube({q:"music"}, {key:"fixture",fetcher:async(url, opts)=>{
    assert.equal(opts.headers["X-Goog-Api-Key"],"fixture"); assert.equal(url.searchParams.has("key"),false);
    return new Response(JSON.stringify({ items:[{id:{videoId:fixture},snippet:{title:"Fixture",channelTitle:"Channel",thumbnails:{medium:{url:"https://i.ytimg.com/example.jpg"}},audio:"https://invalid.test/music"}}],nextPageToken:"next"}));
  }});
  assert.deepEqual(data,{items:[{id:fixture,title:"Fixture",channel:"Channel",thumbnail:"https://i.ytimg.com/example.jpg"}],nextPageToken:"next"});
});
test("configuration endpoint reports a boolean, not the key", async () => {
  const prior=process.env.YOUTUBE_API_KEY; process.env.YOUTUBE_API_KEY="fixture";
  const res={setHeader(){},end(body){this.body=JSON.parse(body)}};
  await youtubeHandler({method:"GET",url:"/api/youtube?status=1"},res);
  assert.deepEqual(res.body,{configured:true});
  if(prior===undefined) delete process.env.YOUTUBE_API_KEY; else process.env.YOUTUBE_API_KEY=prior;
});
