// Kontrole bramy bezpieczeństwa paczki (WO-RCS-NAVIGATOR-OPS-003, pakiet B7).
// Każda kontrola: { id, title, basis, method, check(env), mutants }; check() zwraca { ok, fails, facts, data }
// albo rzuca Inconclusive. Mierzymy zachowanie strony w przeglądarce, nie deklaracje w kodzie (WO-002 §9).
import fs from "node:fs";
import path from "node:path";
import { DESKTOP, Inconclusive, MOBILE, STORAGE, collector, openApp } from "./harness.mjs";

const BOTH = [["komputer", DESKTOP], ["telefon", MOBILE]];
const pageIds = (page) => page.evaluate(() => Array.from(nodeIndex.keys()));
const goTo = (page, id) => page.evaluate((x) => navigateTo(x, "layer-map"), id);
const settle = (page) => page.waitForTimeout(40);

// Przejście przez wszystkie strony i wszystkie podglądy działań (mock-rag-*), z otwarciem Panelu.
// `inspect(where)` biegnie po każdej stronie i każdym podglądzie, zanim następny widok zastąpi DOM
// (recenzja Codex, PR #1959: kontrola tylko końcowego DOM przepuszczała wadę na innych stronach).
async function walk(page, inspect = null) {
  let pages = 0;
  let previews = 0;
  for (const id of await pageIds(page)) {
    await goTo(page, id);
    await settle(page);
    pages += 1;
    if (id === "rotary-updates") {
      await page.click("#updates-tab-forwarded");
      while (await page.locator("[data-updates-more]").isVisible()) await page.click("[data-updates-more]");
    }
    if (inspect) await inspect(id);
    await page.locator("#contentView details.knowledge-tools").evaluateAll((items) => items.forEach((item) => { item.open = true; }));
    const actions = await page.$$eval("#contentView [data-action^='mock-rag-']", (bs) => bs.map((b) => b.getAttribute("data-action")));
    for (const action of actions) {
      await page.click(`#contentView [data-action='${action}']`);
      previews += 1;
      if (inspect) await inspect(`${id} / ${action}`);
    }
  }
  await goTo(page, "planting-registry");
  await page.click("[data-load-map]");
  await page.waitForSelector("[data-map-canvas] .leaflet-overlay-pane svg path");
  if (inspect) await inspect("offline-map");
  await page.click("[data-hide-map]");
  await page.evaluate(() => document.querySelector('.top-actions [data-action="panel"]')?.click());
  await page.waitForTimeout(300);
  return { pages, previews };
}

// Zbieranie naruszeń polityki treści w stronie (zdarzenie securitypolicyviolation).
const watchCsp = (context) =>
  context.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (e) => window.__cspViolations.push(`${e.violatedDirective} ${e.blockedURI || ""}`.trim()));
  });

// Wymagane dyrektywy CSP; brak albo słabsza wartość = FAIL.
const REQUIRED_CSP = {
  "default-src": ["'none'"],
  "script-src": ["'self'"],
  "connect-src": ["'none'"],
  "object-src": ["'none'"],
  "base-uri": ["'none'"],
  "form-action": ["'none'"]
};
const FORBIDDEN_SOURCES = ["'unsafe-inline'", "'unsafe-eval'", "*", "http:", "https:", "data:"];
// Dozwolone źródła każdej dyrektywy pobierania, także nadpisujących (*-src-elem, *-src-attr), bo te
// mają pierwszeństwo przed script-src/style-src (recenzja Codex, PR #1959: script-src-elem z obcym
// serwerem przechodził). Obrazy mogą mieć data: (ikony w CSS); reszta tylko 'self' albo 'none'.
const FETCH_DIRECTIVE = /^[a-z]+-src(-elem|-attr)?$/;
const allowedSources = (k) => (/^img-src/.test(k) ? ["'self'", "data:", "'none'"] : ["'self'", "'none'"]);

function parseCsp(html) {
  const m = /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i.exec(html);
  if (!m) return null;
  return Object.fromEntries(m[1].split(";").map((d) => d.trim()).filter(Boolean).map((d) => { const [k, ...v] = d.split(/\s+/); return [k.toLowerCase(), v]; }));
}

const PAYLOAD = `<img src="x" data-rcs-pwn onerror="window.__pwn=(window.__pwn||0)+1"><script>window.__pwn=(window.__pwn||0)+1</script>`;
const BAD_URL = "javascript:window.__pwn=(window.__pwn||0)+1";

export const SECURITY_CHECKS = [
  {
    id: "SEC-01",
    title: "Paczka nie wysyła żadnych żądań poza swój katalog",
    basis: "WO-003 B7; §6 „paczka z dodanym zasobem zewnętrznym przechodzi”",
    method: "Komputer i telefon: wszystkie strony, wszystkie podglądy działań, Panel. Każde żądanie http(s)/ws(s) spoza katalogu aplikacji jest przerywane i liczone, a próba zatrzymana wcześniej przez CSP liczy się tak samo; dozwolone 0.",
    async check(env) {
      const c = collector();
      let pages = 0;
      for (const [name, viewport] of BOTH) {
        // Próba wyjścia liczy się także wtedy, gdy zatrzymała ją CSP (żądanie wtedy nie powstaje).
        const context = await env.browser.newContext({ viewport });
        await watchCsp(context);
        const app = await openApp({ ...env, browser: { newContext: async () => context } }, { viewport });
        try {
          const w = await walk(app.page);
          pages += w.pages;
          const blocked = (await app.page.evaluate(() => window.__cspViolations)).filter((v) => /\b(https?|wss?):\/\//.test(v));
          c.expect(app.foreign.length === 0, `${name}: żądania poza paczkę: ${[...new Set(app.foreign)].slice(0, 3).join(", ")}`);
          c.expect(blocked.length === 0, `${name}: próby wyjścia zatrzymane przez CSP: ${[...new Set(blocked)].slice(0, 3).join("; ")}`);
          c.expect(app.sockets.length === 0, `${name}: połączenia WebSocket: ${app.sockets.join(", ")}`);
          c.expect(app.errors.length === 0, `${name}: błędy JS: ${app.errors.slice(0, 2).join("; ")}`);
          c.fact(`${name}: stron ${w.pages}, podglądów ${w.previews}, żądań ${app.requests.length}, wszystkie z katalogu paczki`);
        } finally {
          await app.close();
        }
      }
      if (!pages) throw new Inconclusive("nie przeszła żadna strona");
      return c.done();
    },
    mutants: [
      { name: "zasób z zewnętrznego serwera dodany do aplikacji", ops: [{ file: "app.js", append: 'new Image().src = "https://example.invalid/pixel.png";' }] },
      { name: "zasób zewnętrzny przy osłabionej CSP (img-src dowolne)", ops: [{ file: "app.js", append: 'new Image().src = "https://example.invalid/pixel.png";' }, { file: "index.html", find: "img-src 'self' data:", replace: "img-src *" }] }
    ]
  },
  {
    id: "SEC-02",
    title: "Polityka treści (CSP) jest ścisła i strona jej nie narusza",
    basis: "WO-003 B7 (nagłówki i polityka treści)",
    method: "index.html niesie meta CSP z dyrektywami: default-src, script-src, connect-src, object-src, base-uri i form-action, bez 'unsafe-inline', 'unsafe-eval' ani źródeł wieloznacznych w script-src i style-src; każda dyrektywa pobierania, także nadpisująca (*-src-elem, *-src-attr), tylko 'self' albo 'none' (obrazy także data:); przejście komputer + telefon daje 0 zdarzeń securitypolicyviolation.",
    async check(env) {
      const c = collector();
      const csp = parseCsp(fs.readFileSync(path.join(env.appDir, "index.html"), "utf8"));
      if (!c.expect(csp, "index.html bez meta Content-Security-Policy")) return c.done();
      for (const [k, want] of Object.entries(REQUIRED_CSP)) c.expect(JSON.stringify(csp[k]) === JSON.stringify(want), `CSP ${k}: ${JSON.stringify(csp[k] || null)}, wymagane ${want.join(" ")}`);
      for (const k of ["script-src", "style-src"]) for (const bad of FORBIDDEN_SOURCES) c.expect(!(csp[k] || []).includes(bad), `CSP ${k} dopuszcza ${bad}`);
      for (const [k, sources] of Object.entries(csp)) {
        if (!FETCH_DIRECTIVE.test(k)) continue;
        const extra = sources.filter((x) => !allowedSources(k).includes(x));
        c.expect(extra.length === 0, `CSP ${k} dopuszcza ${extra.join(" ")} (dozwolone: ${allowedSources(k).join(" ")})`);
      }
      for (const [name, viewport] of BOTH) {
        const context = await env.browser.newContext({ viewport });
        await watchCsp(context);
        const app = await openApp({ ...env, browser: { newContext: async () => context } }, { viewport });
        try {
          await walk(app.page);
          const v = await app.page.evaluate(() => window.__cspViolations);
          c.expect(v.length === 0, `${name}: naruszenia CSP (${v.length}): ${[...new Set(v)].slice(0, 3).join("; ")}`);
          c.expect(app.errors.length === 0, `${name}: błędy JS: ${app.errors.slice(0, 2).join("; ")}`);
        } finally {
          await app.close();
        }
      }
      c.fact(`CSP: ${Object.entries(csp).map(([k, v]) => `${k} ${v.join(" ")}`).join("; ")}`);
      c.fact("0 naruszeń CSP na komputerze i telefonie");
      return c.done();
    },
    mutants: [
      { name: "meta CSP usunięta", ops: [{ file: "index.html", find: '<meta http-equiv="Content-Security-Policy"', replace: '<meta name="x-removed-csp"' }] },
      { name: "script-src-elem nadpisuje script-src obcym serwerem", ops: [{ file: "index.html", find: "script-src 'self';", replace: "script-src 'self'; script-src-elem 'self' https://example.invalid;" }] },
      { name: "style-src-attr dopuszcza style w znacznikach", ops: [{ file: "index.html", find: "style-src 'self';", replace: "style-src 'self'; style-src-attr 'unsafe-inline';" }] },
      { name: "styl w znaczniku wrócił (naruszenie CSP)", ops: [{ file: "app.js", find: '<article class="content-card">', replace: '<article class="content-card" style="--node-accent: #17458f">' }] }
    ]
  },
  {
    id: "SEC-03",
    title: "Treść z danych nie staje się kodem strony",
    basis: "WO-003 B7; §6 „kafel z tekstem zawierającym znacznik <script> wykonuje go”",
    method: "Komputer: pola tekstowe kafli, źródeł, ekspertów, materiałów klubu i komunikatów dostają znaczniki img/onerror i script; adresy dostają javascript:. Identyfikatory, daty i pola sterujące zachowują schemat. Wszystkie sekcje, wszystkie 68 komunikatów i podglądy: inspekcja DOM po każdym widoku, bez wykonania kodu, wstrzykniętych elementów i niedozwolonych protokołów. Pełne UI pokazuje ekspertów bez odrębnego profilu zarządu; kontrola wymaga rzeczywiście wyrenderowanych kart.",
    async check(env) {
      const c = collector();
      const app = await openApp(env, { viewport: DESKTOP });
      try {
        const injected = await app.page.evaluate(({ payload, badUrl }) => {
          let fields = 0;
          const skip = (k) => k === "id" || /^(?:value|date|receivedAt|checkedAt|time|category|categories|format|type|sourceSlideId|logoDataUrl)$/.test(k) || /Id$|Ids$|^parent|^children$|^tier$|^kind$|^licenseMode$|^status$|^accent$/.test(k);
          const seen = new Set();
          const poison = (obj) => {
            if (!obj || typeof obj !== "object" || seen.has(obj)) return;
            seen.add(obj);
            for (const [k, v] of Object.entries(obj)) {
              if (/^(?:url|href|src|webp|video|primaryResource)$/.test(k) && typeof v === "string" && v) { obj[k] = badUrl; fields += 1; }
              else if (typeof v === "string" && !skip(k)) { obj[k] = v + payload; fields += 1; }
              else if (Array.isArray(v)) v.forEach((x, i) => { if (typeof x === "string" && !skip(k)) { v[i] = x + payload; fields += 1; } else poison(x); });
              else if (v && typeof v === "object") poison(v);
            }
          };
          for (const n of nodeIndex.values()) poison(n);
          for (const s of knowledgeSources) poison(s);
          // Karty dla zarządu to osobna kolekcja (recenzja Codex, PR #1959): bez niej ładunek nie trafiał do kart.
          for (const card of ngosExpertCards) poison(card);
          poison(window.RCS_MATERIALS);
          poison(window.RCS_FEATURE_DATA);
          poison(window.RCS_ROTARY_UPDATES_DATA);
          poison(window.RCS_RI_NEWS_DATA);
          window.RCS_EDITORIAL_DATA.entries.push({ id: '00000000-0000-4000-8000-000000000001', type: 'communication', sectionId: 'news', title: 'Editorial fixture', summary: 'Synthetic summary', body: 'Synthetic body' });
          poison(window.RCS_EDITORIAL_DATA);
          return fields;
        }, { payload: PAYLOAD, badUrl: BAD_URL });
        if (injected < 100) throw new Inconclusive(`za mało pól z ładunkiem (${injected}); sonda nie dotarła do danych`);
        const planted = new Set();
        let cardsSeen = 0;
        const badLinks = new Set();
        let inspections = 0;
        const inspect = async (where) => {
          inspections += 1;
          cardsSeen += await app.page.locator("#contentView .expert-card").count();
          const r = await app.page.evaluate(() => ({
            planted: document.querySelectorAll("[data-rcs-pwn], script:not([src]), [onerror]").length,
            // Adres z jawnym schematem (javascript:, data:, http: …) musi być https: albo mailto:; adres względny nie niesie schematu.
            links: Array.from(document.querySelectorAll("a[href]")).map((a) => a.getAttribute("href").trim()).filter((h) => /^[a-z][a-z0-9+.-]*:/i.test(h) && !/^(https|mailto):/i.test(h))
          }));
          if (r.planted) planted.add(`${where} (${r.planted})`);
          for (const h of r.links) badLinks.add(`${where}: ${h.slice(0, 40)}`);
        };
        const w = await walk(app.page, inspect);
        // Full UI renders expert cards in the knowledge disclosure, without a separate board profile.
        if (!cardsSeen) throw new Inconclusive("no expert cards were rendered");
        await app.page.waitForTimeout(200);
        const pwn = await app.page.evaluate(() => window.__pwn || 0);
        c.expect(pwn === 0, `wykonał się wstrzyknięty kod (${pwn} razy)`);
        c.expect(planted.size === 0, `wstrzyknięte elementy w DOM: ${[...planted].slice(0, 3).join("; ")}`);
        c.expect(badLinks.size === 0, `odnośniki z niedozwolonym protokołem: ${[...badLinks].slice(0, 2).join("; ")}`);
        c.fact(`pól z ładunkiem ${injected}; stron ${w.pages}, podglądów ${w.previews}, kart eksperckich w widokach ${cardsSeen}; przeglądów DOM ${inspections}; 0 wykonań, 0 wstrzykniętych elementów, 0 niedozwolonych protokołów`);
        return { ...c.done(), data: { injected, ...w, cardsSeen, inspections } };
      } finally {
        await app.close();
      }
    },
    mutants: [
      { name: "escapeHtml przepuszcza znaczniki", ops: [{ file: "app.js", find: "function escapeHtml(value) {\n  return String(value)", replace: "function escapeHtml(value) {\n  return String(value); String(value)" }] },
      { name: "adres źródła bez sprawdzenia protokołu", ops: [{ file: "app.js", find: 'return url.protocol === "https:" ? url.href : null;', replace: "return url.href;" }] },
      { name: "tytuł karty eksperckiej bez escapowania", ops: [{ file: "app.js", find: "<strong>${escapeHtml(card.title)}</strong>", replace: "<strong>${card.title}</strong>" }] },
      { name: "tytuł bez escapowania tylko na jednej, nie ostatniej stronie", ops: [{ file: "app.js", find: "<h1>${escapeHtml(node.label)}</h1>", replace: '<h1>${node.id === "about" ? node.label : escapeHtml(node.label)}</h1>' }] },
      { name: "tytul komunikatu bez escapowania", ops: [{ file: "rotary-updates.js", find: "e(entry.title) + '</h2>'", replace: "entry.title + '</h2>'" }] },
      { name: "tytul wiadomosci RSS bez escapowania", ops: [{ file: "rotary-updates.js", find: "const title = e(entry.title);", replace: "const title = entry.title;" }] },
      { name: "tytul komunikatu redakcyjnego bez escapowania", ops: [{ file: "editorial.js", find: '<h2>${e(item.title)}</h2>', replace: '<h2>${item.title}</h2>' }] }
    ]
  },
  {
    id: "SEC-04",
    title: "Linki zewnętrzne nie przekazują adresu strony ani dostępu do okna",
    basis: "WO-003 B7 (linki zewnętrzne)",
    method: "index.html: meta referrer = no-referrer. Wszystkie strony (komputer): każdy odnośnik z target=_blank ma rel z noopener i noreferrer. W paczce kanału innego niż dev dodatkowo meta robots z noindex.",
    async check(env) {
      const c = collector();
      const html = fs.readFileSync(path.join(env.appDir, "index.html"), "utf8");
      c.expect(/<meta\s+name="referrer"\s+content="no-referrer"/i.test(html), "brak meta referrer = no-referrer");
      const app = await openApp(env, { viewport: DESKTOP });
      try {
        let blank = 0;
        const bad = new Set();
        for (const id of await pageIds(app.page)) {
          await goTo(app.page, id);
          await settle(app.page);
          for (const rel of await app.page.$$eval('a[target="_blank"]', (as) => as.map((a) => a.getAttribute("rel") || ""))) {
            blank += 1;
            const parts = rel.split(/\s+/);
            if (!parts.includes("noopener") || !parts.includes("noreferrer")) bad.add(`${id}: rel="${rel}"`);
          }
        }
        if (!blank) throw new Inconclusive("żaden odnośnik z target=_blank: kontrola nie ma czego mierzyć");
        c.expect(bad.size === 0, `odnośniki bez noopener/noreferrer: ${[...bad].slice(0, 3).join("; ")}`);
        const channel = await app.page.evaluate(() => RELEASE.channel);
        if (channel !== "dev") c.expect(/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html), `kanał ${channel} bez meta robots noindex`);
        c.fact(`odnośników z target=_blank: ${blank}, wszystkie z noopener noreferrer; meta referrer no-referrer; kanał ${channel}${channel !== "dev" ? ", noindex obecny" : " (noindex dotyczy paczki)"}`);
        return c.done();
      } finally {
        await app.close();
      }
    },
    mutants: [
      { name: "link źródła bez noreferrer", ops: [{ file: "app.js", find: 'target="_blank" rel="noopener noreferrer"', replace: 'target="_blank" rel="noopener"' }] },
      { name: "meta referrer usunięta", ops: [{ file: "index.html", find: '<meta name="referrer" content="no-referrer" />', replace: "" }] }
    ]
  },
  {
    id: "SEC-05",
    title: "Pamięć przeglądarki trzyma tylko znane klucze aplikacji",
    basis: "WO-003 B7 (zawartość pamięci przeglądarki); WO-003 §2 (bez danych osobowych)",
    method: "Komputer: wszystkie strony i podglądy, Panel. Klucze localStorage ⊆ znane klucze aplikacji (STORAGE w harness); żadna wartość nie zawiera pól imię/nazwisko/e-mail/telefon; sessionStorage dopuszcza tylko liczbowe pozycje przewinięcia znanych sekcji; bez identyfikatora analityki.",
    async check(env) {
      const c = collector();
      const app = await openApp(env, { viewport: DESKTOP });
      try {
        await walk(app.page);
        const st = await app.page.evaluate(() => ({
          local: Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])),
          session: Object.fromEntries(Object.keys(sessionStorage).map((k) => [k, sessionStorage.getItem(k)]))
        }));
        const known = new Set(Object.values(STORAGE));
        const foreignKeys = Object.keys(st.local).filter((k) => !known.has(k));
        c.expect(foreignKeys.length === 0, `nieznane klucze localStorage: ${foreignKeys.join(", ")}`);
        const personal = Object.entries(st.local).filter(([, v]) => /"(imie|imię|nazwisko|name|email|e-mail|telefon|phone)"\s*:/i.test(v)).map(([k]) => k);
        c.expect(personal.length === 0, `pola osobowe w kluczach: ${personal.join(", ")}`);
        const unexpected = Object.keys(st.session).filter((key) => key !== STORAGE.scroll);
        c.expect(unexpected.length === 0, "Nieznane klucze sesji: " + unexpected.join(", "));
        if (st.session[STORAGE.scroll]) {
          const scroll = JSON.parse(st.session[STORAGE.scroll]);
          const ids = await pageIds(app.page);
          c.expect(scroll && typeof scroll === "object" && Object.entries(scroll).every(([key, value]) => ids.includes(key) && Number.isFinite(value) && value >= 0), "Nieprawidlowe dane pozycji przewiniecia");
        }
        if (st.local[STORAGE.privacy]) c.expect(st.local[STORAGE.privacy] === "1", "Nieprawidlowe potwierdzenie prywatnosci");
        c.fact(`localStorage: ${Object.keys(st.local).length} kluczy, wszystkie znane; sessionStorage: tylko pozycje przewinięcia znanych sekcji`);
        return c.done();
      } finally {
        await app.close();
      }
    },
    mutants: [
      { name: "aplikacja zapisuje dodatkowy klucz", ops: [{ file: "app.js", append: 'localStorage.setItem("rcs.extra.tracking", "1");' }] },
      { name: "identyfikator sesji tworzony mimo wyłączonych statystyk", ops: [{ file: "app.js", append: "ensureSessionId();" }] }
    ]
  }
];
