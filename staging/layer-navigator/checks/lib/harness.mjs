// Wspólny aparat bram Navigatora: przeglądarka, mutanty, otwieranie aplikacji.
// Trójstan (R8): PASS / FAIL / NIEROZSTRZYGNIETE. Brak przeglądarki, pliku albo
// warunku wstępnego pomiaru to NIEROZSTRZYGNIETE, nigdy FAIL ani PASS.
import { createRequire } from "node:module";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

export const APP_FILES = ["rotary-ri-news-data.js","release.js","newsletter.html","index.html","app.js","styles.css","club.css","interactive.css","security.js","materials.js","club-content.js","feature-data.js","interactive.js","organization.js","navigation.js","experience.js","planting-data.js","poland-outline.js","planting-map.js","rotary-updates-data.js","rotary-updates.js"];
// Pliki wydania, obecne tylko w paczce.
export const RELEASE_FILES = ["release.js"];
export const DESKTOP = { width: 1440, height: 900 };
export const MOBILE = { width: 390, height: 844 };

// Wyjątek „nie umiem tego zmierzyć”: warunek wstępny pomiaru nie zaszedł.
export class Inconclusive extends Error {}

export function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const candidates = [process.env.RCS_PLAYWRIGHT, "playwright", "/opt/node-tools/node_modules/playwright"].filter(Boolean);
  const errors = [];
  for (const candidate of candidates) {
    try {
      const mod = require(candidate);
      if (mod?.chromium) {
        let version = "nieznana";
        try {
          version = require(`${candidate}/package.json`).version;
        } catch {
          /* wersja jest informacją, nie warunkiem */
        }
        return { chromium: mod.chromium, source: candidate, version, errors };
      }
      errors.push(`${candidate}: moduł bez chromium`);
    } catch (error) {
      errors.push(`${candidate}: ${error.code || error.message}`);
    }
  }
  return { chromium: null, source: null, version: null, errors };
}

export async function launchBrowser() {
  const pw = loadPlaywright();
  if (!pw.chromium) {
    return { browser: null, reason: `brak modułu playwright (${pw.errors.join("; ")})` };
  }
  try {
    const browser = await pw.chromium.launch(
      process.env.RCS_CHROMIUM ? { executablePath: process.env.RCS_CHROMIUM } : {}
    );
    return { browser, playwright: { source: pw.source, version: pw.version, chromium: browser.version() } };
  } catch (error) {
    // Pierwszy wiersz komunikatu bywa ogólny; przyczyna (np. brak biblioteki systemowej)
    // stoi w dalszych wierszach dziennika startu, więc powód niesie także je.
    const lines = String(error.message).split("\n").map((line) => line.trim()).filter(Boolean);
    const cause = lines.filter((line) => /error while loading|cannot open shared|No such file|sandbox|Host system is missing|Missing libraries|lib[\w.+-]+\.so/i.test(line)).slice(0, 4);
    return { browser: null, reason: `przeglądarka nie wystartowała: ${[lines[0], ...cause].join(" | ")}` };
  }
}

// Mutant = kopia aplikacji ze zmianą, na której kontrola ma dać FAIL (R7).
// Operacje: { file, find, replace } - `find` musi wystąpić DOKŁADNIE raz, inaczej
// mutant nie jest tym, za co się podaje; { file, append } - dopisek na końcu pliku.
export function buildMutant(appDir, ops) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rcs-mutant-"));
  // Konfiguracja wydania (release.js w paczce) jedzie z mutantem: inaczej mutant paczki uruchamia
  // kanał „dev” i różni się od oryginału czymś więcej niż zamierzoną zmianą (recenzja Codexa do #1938).
  for (const name of fs.readdirSync(appDir)) {
    if (["checks", "tests", "node_modules"].includes(name)) continue;
    fs.cpSync(path.join(appDir, name), path.join(dir, name), { recursive: true, dereference: false, filter: (from) => !fs.lstatSync(from).isSymbolicLink() });
  }
  for (const op of ops) {
    const file = path.join(dir, op.file);
    const source = fs.readFileSync(file, "utf8");
    if (op.append !== undefined) {
      fs.writeFileSync(file, `${source}\n${op.append}\n`);
      continue;
    }
    const count = source.split(op.find).length - 1;
    if (count !== 1) {
      removeDir(dir);
      return { dir: null, reason: `wzorzec mutanta wystąpił ${count} razy zamiast 1 w ${op.file}: ${JSON.stringify(op.find.slice(0, 70))}` };
    }
    fs.writeFileSync(file, source.split(op.find).join(op.replace));
  }
  return { dir, reason: null };
}

export function removeDir(dir) {
  if (!dir) return;
  const target = path.resolve(dir);
  const parent = path.resolve(os.tmpdir());
  if (path.dirname(target) !== parent || !path.basename(target).startsWith("rcs-mutant-")) throw new Error("Unbounded mutant cleanup rejected");
  fs.rmSync(target, { recursive: true, force: true });
}

// Zbieracz asercji: kontrola zwraca wszystkie niezgodności naraz, nie pierwszą.
export function collector() {
  const fails = [];
  const facts = [];
  return {
    expect(condition, message) {
      if (!condition) fails.push(message);
      return Boolean(condition);
    },
    fact(message) {
      facts.push(message);
    },
    done() {
      // Zdania "fact" opisują stan zgodny z kryterium. Gdy kontrola zapadła,
      // nie są już prawdziwe w całości, więc raport niesie wtedy same "fails".
      return { ok: fails.length === 0, fails, facts: fails.length === 0 ? facts : [] };
    }
  };
}

export const STORAGE = {
  stats: "rcs.layerNavigator.adaptive.stats",
  settings: "rcs.layerNavigator.adaptive.settings",
  dismissed: "rcs.layerNavigator.adaptive.dismissedSuggestions",
  analyticsSettings: "rcs.layerNavigator.analytics.settings",
  aggregate: "rcs.layerNavigator.analytics.aggregate",
  sessionId: "rcs.layerNavigator.analytics.sessionId",
  demographics: "rcs.layerNavigator.demographicUx.settings",
  privacy: "rcs.privacyNotice.acknowledged",
  scroll: "rcs.navigator.scroll.v1"
};

// Stały, odległy znacznik czasu: świeżość użycia nie zmienia wyniku między przebiegami.
export const OLD_TS = Date.UTC(2026, 0, 1);

export function stat(nodeId, visitCount, openCount = 0) {
  return {
    nodeId,
    visitCount,
    openCount,
    expandCount: 0,
    dwellTimeMs: 0,
    manuallyPinned: false,
    lastVisitedAt: OLD_TS
  };
}

export function statsOf(entries) {
  return Object.fromEntries(entries.map(([id, visits, opens]) => [id, stat(id, visits, opens || 0)]));
}

// Otwiera aplikację w świeżym kontekście. `seed` trafia do localStorage PRZED startem
// aplikacji i tylko przy pierwszym wczytaniu karty (znacznik w window.name), więc
// przeładowanie strony w kontroli trwałości nie nadpisuje tego, co zapisała aplikacja.
// Każde żądanie http(s)/ws(s) jest zapisywane i przerywane - brama sama nie wychodzi do sieci.
export async function openApp(env, { viewport = DESKTOP, seed = null, release = null } = {}) {
  const context = await env.browser.newContext({ viewport });
  context.setDefaultTimeout(5000);
  const foreign = [];
  const requests = [];
  const errors = [];
  const dialogs = [];
  const sockets = [];
  await guardNetwork(context, env.url, foreign);
  if (seed) {
    const payload = Object.fromEntries(Object.entries(seed).map(([key, value]) => [key, JSON.stringify(value)]));
    await context.addInitScript((data) => {
      if (window.name === "__rcs_seeded__") return;
      for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value);
      window.name = "__rcs_seeded__";
    }, payload);
  }
  // Pola wydania narzucone z zewnątrz (np. referenceDate). Nakładają się na release.js paczki, jeżeli jest,
  // bo paczka przypisuje window.RCS_RELEASE dopiero po tym skrypcie.
  if (release) {
    await context.addInitScript((data) => {
      let base = {};
      Object.defineProperty(window, "RCS_RELEASE", { configurable: true, get: () => ({ ...base, ...data }), set: (value) => { base = value || {}; } });
    }, release);
  }
  const page = await context.newPage();
  page.on("request", (request) => requests.push(request.url()));
  page.on("pageerror", (error) => errors.push(String(error.message)));
  page.on("dialog", (dialog) => {
    dialogs.push(dialog.type());
    dialog.dismiss().catch(() => {});
  });
  page.on("websocket", (socket) => sockets.push(socket.url()));
  await page.goto(env.url);
  await page.waitForSelector("#contentView h1");
  return {
    page,
    context,
    foreign,
    requests,
    errors,
    dialogs,
    sockets,
    close: () => context.close()
  };
}

// Aplikację serwuje lokalny serwer HTTP (127.0.0.1, port przydzielony przez system), nie adres file://.
// Zmierzone 2026-12-11 (raport M2, P-26): przy file:// Chromium przy przeładowaniu czasem przenosi
// stronę do nowego procesu z pustym localStorage - 12 z 72 prób pod obciążeniem, a przez HTTP 0 z 72.
// Strona klubu działa przez HTTPS, więc pomiar przez HTTP jest bliższy temu, co widzi człowiek.
let server = null;
const served = new Map();
const CONTENT_TYPES = { ".webp": "image/webp", ".jpeg": "image/jpeg", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".pdf": "application/pdf", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".txt": "text/plain; charset=utf-8" };

export async function startAppServer() {
  if (server) return server;
  const instance = http.createServer((request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    const match = /^\/a(\d+)\/(.*)$/.exec(decodeURIComponent(url.pathname));
    const root = match && served.get(Number(match[1]));
    const file = root && path.resolve(root, match[2] || "index.html");
    if (!["GET", "HEAD"].includes(request.method) || !file || !file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("nie ma");
      return;
    }
    const size = fs.statSync(file).size;
    const headers = { "content-type": CONTENT_TYPES[path.extname(file)] || "application/octet-stream",
      "cache-control": "no-store", "accept-ranges": "bytes" };
    const range = request.headers.range && /^bytes=(\d+)-(\d*)$/.exec(request.headers.range);
    let start = 0, end = size - 1;
    if (range) { start = Number(range[1]); end = range[2] ? Math.min(Number(range[2]), end) : end; }
    if (range && (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size)) {
      response.writeHead(416, { ...headers, "content-range": `bytes */${size}` });
      response.end();
      return;
    }
    if (range) headers["content-range"] = `bytes ${start}-${end}/${size}`;
    response.writeHead(range ? 206 : 200, { ...headers, "content-length": Math.max(0, end - start + 1) });
    if (request.method === "HEAD" || !size) response.end();
    else fs.createReadStream(file, { start, end }).pipe(response);
  });
  await new Promise((resolve, reject) => {
    instance.once("error", reject);
    instance.listen(0, "127.0.0.1", resolve);
  });
  server = instance;
  return server;
}

export async function stopAppServer() {
  if (!server) return;
  const instance = server;
  server = null;
  served.clear();
  instance.closeAllConnections?.();
  await new Promise((resolve) => instance.close(() => resolve()));
}

export function appUrl(appDir) {
  if (!server) throw new Error("serwer aplikacji nie wystartował (startAppServer)");
  const root = path.resolve(appDir);
  let id = [...served.entries()].find(([, dir]) => dir === root)?.[0];
  if (id === undefined) {
    id = served.size + 1;
    served.set(id, root);
  }
  return `http://127.0.0.1:${server.address().port}/a${id}/index.html`;
}

// Katalog, z którego aplikacja ma prawo pobierać pliki: wszystko inne jest blokowane i liczone.
export const ownPrefix = (url) => url.replace(/index\.html$/, "");

export async function guardNetwork(context, url, foreign = []) {
  const own = ownPrefix(url);
  await context.route(/^(https?|wss?):\/\//, (route) => {
    const target = route.request().url();
    if (target.startsWith(own)) return route.continue();
    foreign.push(target);
    return route.abort();
  });
  return foreign;
}

// --- czynności i odczyty w stronie -----------------------------------------

export const tileIds = (page) =>
  page.evaluate(() => Array.from(document.querySelectorAll("#contentView .tile-button")).map((b) => b.dataset.nodeId));

export const go = (page, nodeId) => page.evaluate((id) => navigateTo(id, "layer-map"), nodeId);

export const goHome = (page) => page.evaluate(() => navigateTo("home", "home", { resetHistory: true }));

export const readStorage = (page) =>
  page.evaluate(() => {
    const dump = (store) => {
      const out = {};
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        const raw = store.getItem(key);
        try {
          out[key] = JSON.parse(raw);
        } catch {
          out[key] = raw;
        }
      }
      return out;
    };
    return { local: dump(localStorage), session: dump(sessionStorage), cookie: document.cookie };
  });

export const suggestionCards = (page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll(".layer-educational-suggestions .layer-educational-card")).map((card) => ({
      target: card.querySelector('[data-action="navigate"]')?.dataset.nodeId || null,
      label: card.querySelector("strong")?.textContent.trim() || "",
      reason: card.querySelector("span")?.textContent.trim() || "",
      explanation: card.querySelector("p")?.textContent.trim() || "",
      text: card.textContent.replace(/\s+/g, " ").trim(),
      links: card.querySelectorAll("a[href]").length
    }))
  );

export const frequentIds = (page) =>
  page.evaluate(() => {
    const section = document.getElementById("frequentSection");
    if (!section.classList.contains("is-visible")) return [];
    return Array.from(section.querySelectorAll("[data-node-id]")).map((b) => b.dataset.nodeId);
  });

export async function openPanel(page) {
  const open = await page.evaluate(() => document.getElementById("controlPanel").classList.contains("is-open"));
  if (!open) await page.click('.top-actions [data-action="panel"]');
}

// Przełącznik w Panelu ustawiany tak, jak robi to człowiek: kliknięciem w wiersz etykiety.
export async function setSwitch(page, id, wanted) {
  await openPanel(page);
  const current = await page.evaluate((x) => document.getElementById(x).checked, id);
  if (current !== wanted) {
    await page.locator("label.switch-row", { has: page.locator(`#${id}`) }).click();
  }
  return page.evaluate((x) => document.getElementById(x).checked, id);
}

// Generator pseudolosowy ze stałym ziarnem: losowe stany są te same w każdym przebiegu.
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
