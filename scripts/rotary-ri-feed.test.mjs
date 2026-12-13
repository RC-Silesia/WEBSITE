import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { FEED_URL, MAX_BYTES, articleUrl, downloadFeed, emptySnapshot, parseFeed, runtimeScript, synchronize, validateSnapshot } from "./lib/rotary-ri-feed.mjs";
const now = new Date("2026-12-13T08:00:00.000Z");
const url = "https://www.rotary.org/en/articles/2026/12/test-story";
const item = (title = "Public &amp; verified", link = url, date = "Sat, 12 Dec 2026 10:00:00 GMT") =>
  "<item><title>" + title + "</title><link>" + link + "</link><pubDate>" + date + "</pubDate></item>";
const rss = (items = item()) => '<?xml version="1.0"?><rss version="2.0"><channel><title>Rotary International</title><link>https://www.rotary.org/en</link>' + items + "</channel></rss>";
const response = (xml = rss()) => new Response(xml, { headers: { "content-type": "application/rss+xml" } });
const ok = async () => response();

test("RSS: structured parsing, entity decoding, canonical links and stable IDs", () => {
  const entries = parseFeed(rss(), now);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].title, "Public & verified");
  assert.equal(entries[0].publishedAt, "2026-12-12T10:00:00.000Z");
  assert.equal(entries[0].url, url);
  assert.match(entries[0].id, /^ri-[a-f0-9]{16}$/);
  assert.deepEqual(parseFeed(rss(item() + item()), now), entries);
});
test("RSS: latest first, bounded catalogue", () => {
  const items = Array.from({ length: 20 }, (_, i) => item("Title " + i, url + "-" + i, new Date(Date.UTC(2026, 11, 1, i)).toUTCString())).join("");
  const entries = parseFeed(rss(items), now);
  assert.equal(entries.length, 12);
  assert.equal(entries[0].title, "Title 19");
});
test("Reject DTD/entities, malformed/empty feed, script markup and invalid dates", () => {
  for (const xml of [
    '<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]>' + rss(),
    rss('<item><title>&x;</title></item>'),
    "<rss>", rss(""), rss(item("<![CDATA[<img onerror=alert(1)>]]>")),
    rss(item("x", url, "not a date")), rss(item("x", url, "Sun, 20 Dec 2026 10:00:00 GMT")),
    rss().replace("Rotary International", "Other publisher"),
    rss(item() + item("Conflicting title"))
  ]) assert.throws(() => parseFeed(xml, now), undefined, xml.slice(0, 60));
});
test("Reject unsafe hosts, protocols, credentials and URL metadata", () => {
  for (const unsafe of ["http://www.rotary.org/en/articles/2026/12/x", "javascript:alert(1)", "https://www.rotary.org.evil.test/en/articles/2026/12/x",
    "https://user:secret@www.rotary.org/en/articles/2026/12/x", url + "?tracking=x", url + "#x", "https://www.rotary.org/en/login"]) {
    assert.equal(articleUrl(unsafe), "");
    assert.throws(() => parseFeed(rss(item("x", unsafe)), now));
  }
});
test("Successful update binds source digest, metadata digest and checked time", async () => {
  const { snapshot, ok: passed } = await synchronize(emptySnapshot(), { fetchImpl: ok, now });
  assert(passed);
  assert.equal(snapshot.status, "ok");
  assert.equal(snapshot.fetchedAt, now.toISOString());
  assert.equal(snapshot.fetchedAt, snapshot.lastAttemptAt);
  assert.match(snapshot.feedSha256, /^[a-f0-9]{64}$/);
  validateSnapshot(snapshot);
});
test("Repeated failed fetches preserve data, hashes and last successful date", async () => {
  const initial = (await synchronize(emptySnapshot(), { fetchImpl: ok, now })).snapshot;
  const before = JSON.stringify(initial);
  const broken = async () => { throw new Error("Synthetic outage"); };
  const failed = await synchronize(initial, { fetchImpl: broken, now: new Date("2026-12-14T08:00:00Z") });
  const again = await synchronize(failed.snapshot, { fetchImpl: broken, now: new Date("2026-12-15T08:00:00Z") });
  for (const result of [failed, again]) {
    assert.equal(result.ok, false);
    assert.deepEqual(result.snapshot.entries, initial.entries);
    for (const key of ["fetchedAt", "feedSha256", "contentSha256"]) assert.equal(result.snapshot[key], initial[key]);
    assert.equal(result.snapshot.status, "error");
  }
  assert.equal(JSON.stringify(initial), before);
});
test("Malformed remote changes never replace a good cache", async () => {
  const initial = (await synchronize(emptySnapshot(), { fetchImpl: ok, now })).snapshot;
  const result = await synchronize(initial, { fetchImpl: async () => response("<html>error</html>"), now });
  assert.equal(result.ok, false);
  assert.equal(result.snapshot.errorCode, "INVALID_FEED");
  assert.deepEqual(result.snapshot.entries, initial.entries);
});
test("Empty initial cache stays visibly unverified on network failure", async () => {
  const result = await synchronize(emptySnapshot(), { fetchImpl: async () => { throw Error("offline"); }, now });
  assert.equal(result.snapshot.fetchedAt, null);
  assert.equal(result.snapshot.entries.length, 0);
  assert.equal(result.snapshot.status, "error");
});
test("Redirects cannot turn source sync into an arbitrary network client", async () => {
  const calls = [];
  await assert.rejects(() => downloadFeed(async (target) => {
    calls.push(target);
    return new Response(null, { status: 302, headers: { location: "https://example.test/private" } });
  }));
  assert.deepEqual(calls, [FEED_URL]);
  let hops = 0;
  await assert.rejects(() => downloadFeed(async () => { hops++; return new Response(null, { status: 302, headers: { location: FEED_URL } }); }));
  assert.equal(hops, 4);
});
test("Only bounded XML responses are accepted", async () => {
  for (const result of [
    new Response("html", { headers: { "content-type": "text/html" } }),
    new Response("", { status: 503 }),
    new Response("x", { headers: { "content-type": "text/xml", "content-length": String(MAX_BYTES + 1) } }),
    new Response("x".repeat(MAX_BYTES + 1), { headers: { "content-type": "text/xml" } })
  ]) await assert.rejects(() => downloadFeed(async () => result));
});
test("Corrupted cache is rejected before fetching or overwriting", async () => {
  const good = (await synchronize(emptySnapshot(), { fetchImpl: ok, now })).snapshot;
  const changed = structuredClone(good);
  changed.entries[0].title = "Tampered";
  let calls = 0;
  await assert.rejects(() => synchronize(changed, { fetchImpl: async () => { calls++; return response(); }, now }));
  assert.equal(calls, 0);
});
test("Checked-in JSON and generated JS are the same snapshot", () => {
  const source = JSON.parse(fs.readFileSync("staging/layer-navigator/assets/data/rotary-ri-news.json", "utf8"));
  assert.equal(fs.readFileSync("staging/layer-navigator/rotary-ri-news-data.js", "utf8"), runtimeScript(source));
  assert.equal(source.sourceUrl, FEED_URL);
  validateSnapshot(source);
});
