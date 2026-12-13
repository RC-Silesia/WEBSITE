import crypto from "node:crypto";
import { XMLParser, XMLValidator } from "fast-xml-parser";

export const FEED_URL = "https://www.rotary.org/rss.xml";
export const MAX_BYTES = 1024 * 1024;
export const MAX_ENTRIES = 12;
const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");
export class FeedError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const fail = (code, message) => { throw new FeedError(code, message); };
const iso = (value) => typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value));
export function articleUrl(value) {
  try {
    const url = new URL(value);
    return url.origin === "https://www.rotary.org" && !url.username && !url.password && !url.search && !url.hash &&
      /^\/(?:en\/)?articles\/\d{4}\/\d{2}\/[a-z0-9][a-z0-9/-]*$/i.test(url.pathname) ? url.href : "";
  } catch { return ""; }
}
function titleText(value) {
  if (typeof value !== "string" || /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/.test(value)) fail("INVALID_FEED", "Invalid headline");
  const text = value.replace(/\s+/g, " ").trim();
  if (!text || text.length > 240) fail("INVALID_FEED", "Invalid headline length");
  return text;
}
export function emptySnapshot() {
  return { schemaVersion: 1, sourceUrl: FEED_URL, publisher: "Rotary International", language: "en",
    fetchedAt: null, lastAttemptAt: null, status: "never", errorCode: null, feedSha256: null, contentSha256: null, entries: [] };
}
export function parseFeed(xml, now = new Date()) {
  if (Buffer.byteLength(xml) > MAX_BYTES || /<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml)) fail("INVALID_FEED", "Oversized XML or forbidden DTD/entity");
  if (XMLValidator.validate(xml) !== true) fail("INVALID_FEED", "Malformed XML");
  const parsed = new XMLParser({ ignoreAttributes: false, parseTagValue: false, processEntities: true, trimValues: true }).parse(xml);
  const channel = parsed?.rss?.channel;
  if (channel?.title !== "Rotary International" || typeof channel.link !== "string") fail("INVALID_FEED", "Unexpected publisher");
  let channelOrigin;
  try { channelOrigin = new URL(channel.link).origin; } catch { fail("INVALID_FEED", "Invalid channel link"); }
  if (channelOrigin !== "https://www.rotary.org") fail("INVALID_FEED", "Unexpected publisher origin");
  const items = channel.item ? (Array.isArray(channel.item) ? channel.item : [channel.item]) : [];
  if (!items.length || items.length > 200) fail("INVALID_FEED", "Empty or oversized item collection");
  const entries = new Map();
  for (const item of items) {
    const url = typeof item?.link === "string" && articleUrl(item.link);
    if (!url) fail("INVALID_FEED", "Article outside the permitted public source");
    const title = titleText(item.title);
    const date = typeof item.pubDate === "string" ? Date.parse(item.pubDate) : NaN;
    if (!Number.isFinite(date) || date < Date.UTC(2000, 0, 1) || date > now.getTime() + 86400000) fail("INVALID_FEED", "Invalid publication date");
    const entry = { id: "ri-" + sha256(url).slice(0, 16), title, publishedAt: new Date(date).toISOString(), url };
    const previous = entries.get(url);
    if (previous && JSON.stringify(previous) !== JSON.stringify(entry)) fail("INVALID_FEED", "Conflicting duplicate article");
    entries.set(url, entry);
  }
  return Array.from(entries.values()).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.url.localeCompare(b.url)).slice(0, MAX_ENTRIES);
}
export function validateSnapshot(data) {
  if (!data || data.schemaVersion !== 1 || data.sourceUrl !== FEED_URL || data.publisher !== "Rotary International" ||
    data.language !== "en" || !["never", "ok", "error"].includes(data.status) || !Array.isArray(data.entries) || data.entries.length > MAX_ENTRIES) fail("INVALID_CACHE", "Invalid cached snapshot");
  if (data.fetchedAt !== null && !iso(data.fetchedAt) || data.lastAttemptAt !== null && !iso(data.lastAttemptAt)) fail("INVALID_CACHE", "Invalid cached timestamps");
  const ids = new Set();
  for (const entry of data.entries) {
    if (!articleUrl(entry.url) || titleText(entry.title) !== entry.title || !iso(entry.publishedAt) ||
      entry.id !== "ri-" + sha256(entry.url).slice(0, 16) || ids.has(entry.id)) fail("INVALID_CACHE", "Invalid cached article");
    ids.add(entry.id);
  }
  if (data.entries.length) {
    if (!iso(data.fetchedAt) || !/^[a-f0-9]{64}$/.test(data.feedSha256 || "") ||
      data.contentSha256 !== sha256(JSON.stringify(data.entries))) fail("INVALID_CACHE", "Cached articles lack matching evidence hashes");
  } else if (data.fetchedAt !== null || data.feedSha256 !== null || data.contentSha256 !== null) fail("INVALID_CACHE", "Empty cache cannot claim freshness");
  if (data.status === "ok" && (!data.entries.length || data.errorCode !== null || data.lastAttemptAt !== data.fetchedAt)) fail("INVALID_CACHE", "Invalid successful attempt");
  if (data.status === "error" && !["DOWNLOAD_FAILED", "INVALID_FEED"].includes(data.errorCode)) fail("INVALID_CACHE", "Unknown error code");
  if (data.status !== "never" && !iso(data.lastAttemptAt)) fail("INVALID_CACHE", "Missing attempt timestamp");
  if (data.status === "never" && (data.lastAttemptAt !== null || data.entries.length || data.errorCode !== null)) fail("INVALID_CACHE", "Invalid initial cache");
  return data;
}
function permittedFeedUrl(value) {
  try {
    const url = new URL(value);
    return ["https://www.rotary.org", "https://rotary.org"].includes(url.origin) && !url.username && !url.password &&
      !url.search && !url.hash && ["/rss.xml", "/en/rss.xml"].includes(url.pathname);
  } catch { return false; }
}
export async function downloadFeed(fetchImpl = fetch) {
  let target = FEED_URL;
  const signal = AbortSignal.timeout(20000);
  for (let hop = 0; hop <= 3; hop++) {
    let response;
    try {
      response = await fetchImpl(target, { redirect: "manual", signal,
        headers: { Accept: "application/rss+xml, application/xml, text/xml", "User-Agent": "RC-Silesia-RSS/1.0 (+https://github.com/RC-Silesia/WEBSITE)" } });
    } catch { fail("DOWNLOAD_FAILED", "RSS request failed"); }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      let next;
      try { next = new URL(response.headers.get("location"), target).href; } catch { fail("DOWNLOAD_FAILED", "Invalid RSS redirect"); }
      if (!permittedFeedUrl(next) || hop === 3) fail("DOWNLOAD_FAILED", "RSS redirect rejected");
      target = next;
      continue;
    }
    if (response.status !== 200 || !/^(?:text\/xml|application\/(?:rss\+xml|xml))(?:;|$)/i.test(response.headers.get("content-type") || "")) fail("DOWNLOAD_FAILED", "RSS status or content type rejected");
    if (Number(response.headers.get("content-length")) > MAX_BYTES || !response.body) fail("DOWNLOAD_FAILED", "RSS body unavailable or too large");
    const reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > MAX_BYTES) { await reader.cancel(); fail("DOWNLOAD_FAILED", "RSS size limit exceeded"); }
        chunks.push(Buffer.from(value));
      }
    } catch (error) {
      if (error instanceof FeedError) throw error;
      fail("DOWNLOAD_FAILED", "RSS transfer failed");
    } finally { reader.releaseLock(); }
    const bytes = Buffer.concat(chunks);
    let xml;
    try { xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { fail("INVALID_FEED", "Invalid RSS encoding"); }
    return { xml, feedSha256: sha256(bytes) };
  }
  fail("DOWNLOAD_FAILED", "RSS redirect limit exceeded");
}
export async function synchronize(previous, { fetchImpl = fetch, now = new Date() } = {}) {
  validateSnapshot(previous);
  const attemptedAt = now.toISOString();
  try {
    const downloaded = await downloadFeed(fetchImpl);
    const entries = parseFeed(downloaded.xml, now);
    const snapshot = { ...emptySnapshot(), fetchedAt: attemptedAt, lastAttemptAt: attemptedAt, status: "ok",
      feedSha256: downloaded.feedSha256, contentSha256: sha256(JSON.stringify(entries)), entries };
    validateSnapshot(snapshot);
    return { snapshot, ok: true };
  } catch (error) {
    const errorCode = error instanceof FeedError && error.code === "INVALID_FEED" ? "INVALID_FEED" : "DOWNLOAD_FAILED";
    const snapshot = { ...previous, entries: previous.entries.map((entry) => ({ ...entry })), lastAttemptAt: attemptedAt, status: "error", errorCode };
    validateSnapshot(snapshot);
    return { snapshot, ok: false };
  }
}
export function runtimeScript(snapshot) {
  validateSnapshot(snapshot);
  const json = JSON.stringify(snapshot, null, 2).replace(/[<>&\u2028\u2029]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  return "// Generated from assets/data/rotary-ri-news.json; do not edit.\nwindow.RCS_RI_NEWS_DATA = " + json + ";\n";
}
