import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { EditorStore, EditorError, token, digest } from './lib/editor-store.mjs';
import { editorCatalog } from './lib/editor-catalog.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const appDir = path.join(repo, 'staging/layer-navigator');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.json': 'application/json' };
const encode = (value) => JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (char) => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));

export async function startEditorPilot({ port = 0, dataDir, sourceDir = appDir } = {}) {
  dataDir = path.resolve(dataDir || path.join(os.homedir(), '.rc-silesia-editor-pilot'));
  if ([repo, sourceDir].some((root) => dataDir === root || dataDir.startsWith(root + path.sep))) throw new Error('Private editorial data must remain outside the repository and public site.');
  fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
  fs.mkdirSync(path.join(dataDir, 'releases'), { recursive: true });
  const sections = editorCatalog(sourceDir);
  const store = new EditorStore(path.join(dataDir, 'editor.sqlite'), sections);
  let bootstrap = token(), bootstrapExpires = Date.now() + 600000;
  let uploadBusy = false, logins = [];

  function build(entries) {
    const directory = path.join(dataDir, 'releases', randomUUID());
    fs.cpSync(sourceDir, directory, { recursive: true, filter: (from) => !['checks', 'tests', 'node_modules'].includes(path.basename(from)) && !fs.lstatSync(from).isSymbolicLink() });
    for (const entry of entries) if (entry.assetId) {
      const asset = store.db.prepare('SELECT * FROM assets WHERE id=?').get(entry.assetId);
      if (!asset) throw new Error('Missing publication asset');
      entry.image = { src: `assets/img/editorial-${asset.id}.webp`, width: asset.width, height: asset.height, alt: entry.alt, caption: entry.caption };
      fs.copyFileSync(path.join(dataDir, 'uploads', asset.id + '.webp'), path.join(directory, entry.image.src));
      delete entry.assetId;
      delete entry.rightsConfirmed;
    }
    fs.writeFileSync(path.join(directory, 'editorial-data.js'), 'window.RCS_EDITORIAL_DATA = ' + encode({ schemaVersion: 1, entries }) + ';\n');
    execFileSync(process.execPath, [path.join(directory, 'build-manifest.cjs')], { stdio: 'pipe', timeout: 30000 });
    return directory;
  }
  // Refresh application code on restart without discarding published content.
  store.transaction(() => {
    const entries = store.db.prepare('SELECT id,live FROM records WHERE live IS NOT NULL').all().map((item) => ({ id: item.id, ...JSON.parse(item.live) }));
    store.db.prepare("INSERT INTO settings VALUES('site',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(build(entries));
  });
  const activeSite = () => store.db.prepare("SELECT value FROM settings WHERE key='site'").get().value;
  function cookie(request) { return /(?:^|;\s*)rcs_editor=([\w-]{43})(?:;|$)/.exec(request.headers.cookie || '')?.[1]; }
  async function body(request) {
    if (request.headers['content-type'] !== 'application/json') throw new EditorError(415, 'Wymagany JSON.');
    let size = 0; const chunks = [];
    for await (const chunk of request) { size += chunk.length; if (size > 12 * 1024 * 1024) throw new EditorError(413, 'Plik jest za duży.'); chunks.push(chunk); }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new EditorError(400, 'Niepoprawny JSON.'); }
  }
  const server = http.createServer(async (request, response) => {
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'", 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()' };
    function json(status, data = {}) { response.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8' }); response.end(JSON.stringify(data)); }
    try {
      const host = `127.0.0.1:${server.address().port}`, origin = 'http://' + host;
      if (request.headers.host !== host) throw new EditorError(403, 'Niepoprawny host.');
      const url = new URL(request.url, origin);
      if (url.pathname.startsWith('/api/editor/')) {
        if (!['GET', 'POST', 'PUT', 'DELETE'].includes(request.method)) throw new EditorError(405, 'Niedozwolona metoda.');
        if (request.method !== 'GET' && request.headers.origin !== origin) throw new EditorError(403, 'Niepoprawne źródło żądania.');
        const parts = url.pathname.slice('/api/editor/'.length).split('/');
        if (parts[0] === 'login' && request.method === 'POST') {
          logins = logins.filter((at) => at > Date.now() - 60000);
          if (logins.length >= 12) throw new EditorError(429, 'Spróbuj ponownie za minutę.');
          logins.push(Date.now());
          const input = await body(request);
          if (typeof input.token !== 'string' || !/^[\w-]{43}$/.test(input.token)) throw new EditorError(401, 'Niepoprawny link dostępu.');
          let session;
          if (input.token === bootstrap && Date.now() < bootstrapExpires) { bootstrap = null; session = store.session('manager'); }
          else session = store.redeem(input.token);
          headers['Set-Cookie'] = `rcs_editor=${session}; HttpOnly; SameSite=Strict; Path=/api/editor; Max-Age=28800`;
          return json(200, { ok: true });
        }
        let actor = store.actor(cookie(request));
        const read = async () => { const input = await body(request); actor = store.actor(cookie(request)); return input; };
        if (parts[0] === 'me' && request.method === 'GET') return json(200, { actor, sections: sections.filter((section) => actor.role === 'manager' || store.allowed(actor, section.id)), mode: 'local-pilot' });
        if (parts[0] === 'logout' && request.method === 'POST') {
          store.db.prepare('DELETE FROM sessions WHERE hash=?').run(digest(cookie(request)));
          headers['Set-Cookie'] = 'rcs_editor=; HttpOnly; SameSite=Strict; Path=/api/editor; Max-Age=0'; return json(200);
        }
        if (parts[0] === 'editors') {
          store.manager(actor);
          if (request.method === 'GET') return json(200, { editors: store.roster(), limit: 3 });
          if (request.method === 'POST' && parts[2] === 'invite') return json(200, { token: store.invite(actor, parts[1]) });
          if (request.method === 'POST' || request.method === 'PUT') { const input = await read(); return json(200, store.grant(actor, input, parts[1])); }
          if (request.method === 'DELETE') { store.revoke(actor, parts[1]); return json(200); }
        }
        if (parts[0] === 'assets' && parts[1] && request.method === 'GET') {
          const asset = store.db.prepare('SELECT * FROM assets WHERE id=?').get(parts[1]);
          if (!asset) throw new EditorError(404, 'Nie ma takiego obrazu.');
          if (actor.role !== 'manager') store.requireScope(actor, asset.section);
          const data = fs.readFileSync(path.join(dataDir, 'uploads', asset.id + '.webp'));
          response.writeHead(200, { ...headers, 'Content-Type': 'image/webp', 'Content-Length': data.length }); response.end(data); return;
        }
        if (parts[0] === 'assets' && request.method === 'POST') {
          const input = await read(); store.requireScope(actor, input.sectionId);
          if (uploadBusy) throw new EditorError(429, 'Trwa przetwarzanie innego obrazu.');
          if (typeof input.base64 !== 'string' || input.base64.length > 11200000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(input.base64)) throw new EditorError(400, 'Niepoprawny obraz.');
          uploadBusy = true;
          try {
            const bytes = Buffer.from(input.base64, 'base64');
            if (bytes.length > 8 * 1024 * 1024 || store.db.prepare('SELECT COUNT(*) AS n FROM assets').get().n >= 100) throw new EditorError(413, 'Osiągnięto limit obrazów pilotażu lub wielkości pliku.');
            const image = sharp(bytes, { limitInputPixels: 16000000, failOn: 'warning' });
            const metadata = await image.metadata();
            if (!['png', 'jpeg', 'webp'].includes(metadata.format) || (metadata.pages || 1) !== 1) throw new EditorError(400, 'Wybierz pojedynczy obraz PNG, JPEG lub WebP.');
            const { data, info } = await image.rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).timeout({ seconds: 5 }).toBuffer({ resolveWithObject: true });
            // Recheck the grant after asynchronous image processing.
            store.requireScope(store.actor(cookie(request)), input.sectionId);
            const id = randomUUID();
            fs.writeFileSync(path.join(dataDir, 'uploads', id + '.webp'), data);
            store.db.prepare('INSERT INTO assets VALUES(?,?,?,?,?)').run(id, input.sectionId, info.width, info.height, digest(data));
            return json(200, { id, width: info.width, height: info.height });
          } finally { uploadBusy = false; }
        }
        if (parts[0] === 'content') {
          if (request.method === 'GET') return json(200, { records: store.records(actor) });
          const input = await read();
          if (parts[2] === 'restore') return json(200, store.restore(actor, parts[1], input));
          if (parts[2] === 'publish' || parts[2] === 'unpublish') {
            store.publication(actor, parts[1], input.version, parts[2] === 'publish', build); return json(200);
          }
          if (request.method === 'POST' || request.method === 'PUT') return json(200, store.save(actor, input, parts[1]));
        }
        if (parts[0] === 'audit' && request.method === 'GET') { store.manager(actor); return json(200, { entries: store.db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 100').all() }); }
        throw new EditorError(404, 'Nie ma takiej operacji.');
      }
      if (!['GET', 'HEAD'].includes(request.method)) throw new EditorError(405, 'Niedozwolona metoda.');
      const site = activeSite();
      const name = decodeURIComponent(url.pathname).slice(1) || 'index.html';
      const manifest = JSON.parse(fs.readFileSync(path.join(site, 'MANIFEST.json')));
      if (!manifest.files.some((item) => item.path === name) || /^(?:checks|tests)\//.test(name) || /\.(?:cjs|mjs)$/.test(name)) throw new EditorError(404, 'Nie ma takiego pliku.');
      const file = path.resolve(site, name);
      if (!file.startsWith(site + path.sep)) throw new EditorError(404, 'Nie ma takiego pliku.');
      const size = fs.statSync(file).size;
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '');
      const start = range ? Number(range[1]) : 0, end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start > end || start >= size) throw new EditorError(416, 'Niepoprawny zakres.');
      if (range) headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
      response.writeHead(range ? 206 : 200, { ...headers, 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes' });
      if (request.method === 'HEAD') response.end(); else fs.createReadStream(file).pipe(response);
    } catch (error) { if (!response.headersSent) json(error.status || 500, { error: error.status ? error.message : 'Operacja nie powiodła się. Poprzednia publikacja pozostaje dostępna.' }); else response.destroy(); }
  });
  server.requestTimeout = 15000; server.headersTimeout = 10000;
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const bootstrapUrl = `${origin}/editor.html#access=${bootstrap}`;
  fs.writeFileSync(path.join(dataDir, 'manager-access.txt'), bootstrapUrl + '\n', { mode: 0o600 });
  return { origin, bootstrapUrl, store, dataDir, server, close: async () => { await new Promise((resolve) => server.close(resolve)); store.close(); } };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = Object.fromEntries(process.argv.slice(2).map((arg) => arg.replace(/^--/, '').split('=')));
  const pilot = await startEditorPilot({ port: Number(args.port || 0), dataDir: args.data });
  console.log(`LOCAL PILOT ONLY: ${pilot.origin}\nManager access (single-use, 10 minutes): ${path.join(pilot.dataDir, 'manager-access.txt')}\nNo online accounts or email delivery are activated.`);
}
