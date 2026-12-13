// Spójność bramy bezpieczeństwa (WO-003 B7) bez przeglądarki: kontrole, mutanty, CSP i funkcje ochronne aplikacji.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { appUrl, buildMutant, removeDir, startAppServer, stopAppServer } from "../checks/lib/harness.mjs";
import { fileURLToPath } from "node:url";
import { SECURITY_CHECKS } from "../checks/lib/security-checks.mjs";
import { loadApp } from "./load-app.mjs";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");

test("każda kontrola ma identyfikator, podstawę, metodę i co najmniej jeden mutant", () => {
  const ids = SECURITY_CHECKS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 5);
  for (const c of SECURITY_CHECKS) {
    assert.match(c.id, /^SEC-\d\d$/);
    for (const field of ["title", "basis", "method"]) assert.ok(c[field] && c[field].length > 10, `${c.id}.${field}`);
    assert.equal(typeof c.check, "function");
    assert.ok(c.mutants.length >= 1, `${c.id} bez mutanta`);
  }
});

test("każdy mutant typu „znajdź i zamień” trafia w kod dokładnie raz", () => {
  for (const c of SECURITY_CHECKS) for (const m of c.mutants) for (const op of m.ops) {
    if (!op.find) continue;
    const text = readFileSync(join(appDir, op.file), "utf8");
    assert.equal(text.split(op.find).length - 1, 1, `${c.id} „${m.name}”: ${op.file}`);
  }
});

test("index.html: CSP bez stylów i skryptów w znacznikach, referrer no-referrer; app.js bez atrybutów style", () => {
  const html = readFileSync(join(appDir, "index.html"), "utf8");
  const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1] || "";
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /connect-src 'none'/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  assert.match(html, /<meta name="referrer" content="no-referrer" \/>/);
  assert.doesNotMatch(html, /<script>|\son[a-z]+="/i, "skrypt albo obsługa zdarzenia w znaczniku");
  assert.doesNotMatch(readFileSync(join(appDir, "app.js"), "utf8"), /\sstyle="/, "atrybut style w szablonie");
});

test("safeHttpsUrl i safeColor: tylko https i kolor #rgb/#rrggbb", () => {
  const app = loadApp();
  assert.equal(app.safeHttpsUrl("https://prs.ms.gov.pl/krs"), "https://prs.ms.gov.pl/krs");
  for (const bad of ["javascript:alert(1)", "http://example.com", "data:text/html,x", " ", "//example.com", "JaVaScRiPt:x"]) assert.equal(app.safeHttpsUrl(bad), null, bad);
  assert.equal(app.safeColor("#17458f"), "#17458f");
  assert.equal(app.safeColor("#abc"), "#abc");
  for (const bad of ["red", "#12345", "#17458f; background:url(x)", "", undefined]) assert.equal(app.safeColor(bad), "#17458f", String(bad));
});

// Recenzja Codex, PR #1959: CSP omija tylko brama dostępności (wstrzykuje axe), nigdy brama bezpieczeństwa.
test("brama bezpieczeństwa i harness nie omijają CSP", () => {
  for (const f of ["checks/security.mjs", "checks/lib/security-checks.mjs", "checks/lib/harness.mjs"]) assert.doesNotMatch(readFileSync(join(appDir, f), "utf8"), /bypassCSP/, f);
});

test("public communications: 68 entries, stable ordering, search and safe contextual links", () => {
  const app = loadApp();
  assert.equal(app.run("window.RCS_ROTARY_UPDATES_DATA.entries.length"), 68);
  assert.equal(app.run("window.RCS_UPDATES.selectEntries()[0].receivedAt"), "2026-12-09");
  assert.equal(app.run("window.RCS_UPDATES.selectEntries('rotary polska').length"), 3);
  assert.equal(app.run("window.RCS_UPDATES.selectEntries('', 'polio').length"), 2);
  assert.equal(app.run("window.RCS_UPDATES.selectEntries('czlonkostwa').length") > 0, true);
  assert.equal(app.run("window.RCS_UPDATES.selectEntries('nieistniejacy-komunikat').length"), 0);
  for (const bad of ["javascript:alert(1)", "https://rotary.org.pl.evil.test/", "https://user:pass@rotary.org.pl/", "https://rotary.org.pl/?token=private", "//rotary.org.pl/"]) {
    assert.equal(app.run("window.RCS_UPDATES.publicHref(" + JSON.stringify(bad) + ")"), "");
  }
  const data = readFileSync(join(appDir, "rotary-updates-data.js"), "utf8");
  assert.doesNotMatch(data, /messageId|displayUrl|mail\.google|@|tracking|unsubscribe|recipient/i);
});

test("RI freshness is distinct from forwarding dates and exposes failures or stale snapshots", () => {
  const app = loadApp();
  assert(app.run("window.RCS_RI_NEWS_DATA.entries.length > 0 && window.RCS_RI_NEWS_DATA.entries.length <= 12"));
  assert.equal(app.run("window.RCS_UPDATES.newsStatus(Date.parse(window.RCS_RI_NEWS_DATA.fetchedAt)).kind"), "ok");
  assert.equal(app.run("window.RCS_UPDATES.newsStatus(Date.parse(window.RCS_RI_NEWS_DATA.fetchedAt) + 49 * 3600000).kind"), "stale");
  app.run("window.RCS_RI_NEWS_DATA.status = 'error'");
  assert.equal(app.run("window.RCS_UPDATES.newsStatus().kind"), "error");
  app.run("window.RCS_RI_NEWS_DATA.entries = []");
  assert.equal(app.run("window.RCS_UPDATES.newsStatus().kind"), "empty");
});
test("local assets and dimensions cannot inject attributes or traverse directories", () => {
  const app = loadApp();
  for (const bad of ["assets/../app.js", "assets/..\n", "//evil.test/x", "javascript:x", 'assets/x" onerror="x', "data:image/svg+xml,x", "https://evil.test/x"]) {
    assert.equal(app.run("window.RCS_SECURITY.localAsset(" + JSON.stringify(bad) + ")"), "");
  }
  assert.equal(app.run("window.RCS_SECURITY.localAsset('assets/img/test.png')"), "assets/img/test.png");
  assert.equal(app.run("window.RCS_SECURITY.dimension('2 onerror=x')"), 1);
  assert.equal(app.run("window.RCS_SECURITY.dimension(480)"), 480);
  assert.equal(app.safeHttpsUrl("https://user:secret@example.com/"), null);
});
test("offline map has no tile provider or invented public coordinates", () => {
  const app = loadApp();
  assert.equal(app.run("window.RCS_PLANTING_DATA.records.length"), 0);
  assert.equal(app.run("window.RCS_POLAND_OUTLINE.geometry.type"), "Polygon");
  assert.doesNotMatch(readFileSync(join(appDir, "planting-map.js"), "utf8"), /tileLayer|tile\.openstreetmap|fetch\(/);
});

test("mutants retain the complete runtime, local assets and release channel", () => {
  const built = buildMutant(appDir, [{ file: "app.js", append: "// synthetic unit mutation" }]);
  assert(built.dir);
  try {
    for (const file of ["release.js", "rotary-updates.js", "vendor/leaflet/leaflet.js", "assets/img/rotary-rc-silesia-logo.png"]) {
      assert.deepEqual(fs.readFileSync(path.join(built.dir, file)), fs.readFileSync(path.join(appDir, file)));
    }
    assert(!fs.existsSync(path.join(built.dir, "checks")));
    assert.throws(() => removeDir(appDir), /Unbounded/);
  } finally { removeDir(built.dir); }
});

test("standalone and exported newsletters bind their inline stylesheet to its CSP hash", () => {
  const app = loadApp();
  for (const html of [readFileSync(join(appDir, "newsletter.html"), "utf8"), app.run("window.RCS_CLUB.newsletterDocument(escapeHtml)")]) {
    const css = /<style>([\s\S]*?)<\/style>/.exec(html)[1].replace(/\r\n/g, "\n");
    const hash = crypto.createHash("sha256").update(css).digest("base64");
    assert(html.includes("style-src 'sha256-" + hash + "'"));
    assert(!html.includes("unsafe-inline"));
    assert(html.includes("default-src 'none'"));
  }
});

test("browser test server supports bounded media ranges for native seeking", async () => {
  await startAppServer();
  try {
    const video = loadApp().run("window.RCS_MATERIALS.video");
    const url = new URL(video, appUrl(appDir));
    const bytes = fs.readFileSync(path.join(appDir, video));
    const partial = await fetch(url, { headers: { Range: "bytes=0-31" } });
    assert.equal(partial.status, 206);
    assert.equal(partial.headers.get("content-range"), "bytes 0-31/" + bytes.length);
    assert.deepEqual(Buffer.from(await partial.arrayBuffer()), bytes.subarray(0, 32));
    const head = await fetch(url, { method: "HEAD" });
    assert.equal(Number(head.headers.get("content-length")), bytes.length);
    assert.equal((await head.arrayBuffer()).byteLength, 0);
    const invalid = await fetch(url, { headers: { Range: "bytes=" + bytes.length + "-" } });
    assert.equal(invalid.status, 416);
    const outside = await fetch(new URL("../app.js", appUrl(appDir)));
    assert.equal(outside.status, 404);
  } finally { await stopAppServer(); }
});
