import test from "node:test";
import assert from "node:assert/strict";
import { buildCatalogUrl, getCatalog, catalogHandler } from "../server/catalog.js";

test("chart uses the official metadata endpoint", () => {
  assert.equal(buildCatalogUrl({ operation: "chart" }).href, "https://api.deezer.com/chart/0?limit=50");
});
test("search encodes spaces and special characters", () => {
  const url = buildCatalogUrl({ operation: "search", q: " A & B / C? " });
  assert.equal(url.origin, "https://api.deezer.com");
  assert.equal(url.pathname, "/search");
  assert.equal(url.searchParams.get("q"), "A & B / C?");
});
test("detail routes are constrained to valid catalog IDs", () => {
  for (const op of ["album", "playlist", "track", "artist"]) {
    assert.equal(buildCatalogUrl({ operation: op, id: "123" }).pathname, `/${op}/123${op === "artist" ? "/top" : ""}`);
    assert.throws(() => buildCatalogUrl({ operation: op, id: "../evil" }), { status: 400 });
  }
  assert.throws(() => buildCatalogUrl({ operation: "https://example.org" }), { status: 400 });
  assert.throws(() => buildCatalogUrl({ operation: "search", q: " " }), { status: 400 });
});
test("metadata-only responses omit audio URLs recursively", async () => {
  const payload = { tracks: { data: [{ id: 1, title: "Example", preview: "https://example.org/audio" }] } };
  const data = await getCatalog({ operation: "chart" }, async () => new Response(JSON.stringify(payload)));
  assert.deepEqual(data, { tracks: { data: [{ id: 1, title: "Example" }] } });
});
test("upstream outage and catalog errors are handled", async () => {
  await assert.rejects(getCatalog({ operation: "chart" }, async () => new Response("", { status: 503 })), { status: 502 });
  await assert.rejects(getCatalog({ operation: "track", id: "123" }, async () => new Response(JSON.stringify({ error: { code: 800 } }))), { status: 404 });
});
test("handler rejects methods other than GET", async () => {
  const headers = new Map();
  const res = { setHeader: (k,v) => headers.set(k,v), end: value => { res.body = JSON.parse(value); } };
  await catalogHandler({ method: "POST", url: "/api/catalog?operation=chart" }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(headers.get("Allow"), "GET");
});
