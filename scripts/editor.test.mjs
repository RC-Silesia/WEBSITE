import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import http from 'node:http';
import sharp from 'sharp';
import { EditorStore, digest } from './lib/editor-store.mjs';
import { startEditorPilot, appDir } from './serve-editor.mjs';
import { editorCatalog } from './lib/editor-catalog.mjs';

const sections = [{ id: 'events', label: 'Wydarzenia' }, { id: 'rye', label: 'RYE' }, { id: 'news', label: 'Aktualności' }, { id: 'about', label: 'Klub' }];
const manager = { id: 'manager', role: 'manager' };
const grant = (name, scopes = ['events']) => ({ name, email: `${name}@example.test`, sections: scopes });
const page = (sectionId = 'events', title = 'Szkic') => ({ type: 'page', sectionId, title, summary: 'Wprowadzenie', body: 'Treść' });

test('one to three active editors globally; identities and scopes validated; manager cannot edit', () => {
  const store = new EditorStore(':memory:', sections);
  try {
    const first = store.grant(manager, grant('One', ['events', 'rye']));
    store.grant(manager, grant('Two', ['*'])); store.grant(manager, grant('Three', ['news']));
    assert.throws(() => store.grant(manager, grant('Four', ['about'])), /trzy aktywne/);
    assert.throws(() => store.grant(manager, grant('One')), /już wpis/);
    assert.throws(() => store.grant(manager, grant('Five', ['missing'])), /istniejące/);
    assert.throws(() => store.grant(manager, grant('Five', ['*', 'news'])), /istniejące/);
    assert.throws(() => store.save(manager, page()), /Brak uprawnienia/);
    store.revoke(manager, first.id); store.grant(manager, grant('Four', ['about']));
    assert.equal(store.roster().filter((editor) => editor.active).length, 3);
  } finally { store.close(); }
});

test('one-use access, revocation and scope changes invalidate server sessions immediately', () => {
  const store = new EditorStore(':memory:', sections);
  try {
    const editor = store.grant(manager, grant('One'));
    const invite = store.invite(manager, editor.id), session = store.redeem(invite), actor = store.actor(session);
    assert.throws(() => store.redeem(invite), /wykorzystany/);
    assert.throws(() => store.grant(actor, grant('Other')), /nadająca/);
    assert.throws(() => store.save(actor, page('rye')), /Brak uprawnienia/);
    store.grant(manager, grant('One', ['rye']), editor.id);
    assert.throws(() => store.actor(session), /Uprawnienia zmieniono/);
    const renewed = store.redeem(store.invite(manager, editor.id));
    assert(store.allowed(store.actor(renewed), 'rye'));
    store.revoke(manager, editor.id); assert.throws(() => store.actor(renewed), /Sesja wygasła/);
    const second = store.grant(manager, grant('Two'));
    const expired = store.invite(manager, second.id); store.db.prepare('UPDATE credentials SET expires=0 WHERE hash=?').run(digest(expired));
    assert.throws(() => store.redeem(expired), /wygasł/);
  } finally { store.close(); }
});

test('optimistic conflicts, section isolation, draft history and failed build rollback', () => {
  const store = new EditorStore(':memory:', sections);
  try {
    const editor = store.grant(manager, grant('One'));
    const actor = store.actor(store.redeem(store.invite(manager, editor.id)));
    const saved = store.save(actor, page());
    store.publication(actor, saved.id, 1, true, () => '/test/release-1');
    assert.throws(() => store.save(actor, { ...page(), version: 1 }, saved.id), /innej sesji/);
    const updated = store.save(actor, { ...page('events', 'Zmiana'), version: 2 }, saved.id);
    assert.throws(() => store.publication(actor, saved.id, updated.version, true, () => { throw new Error('test-build-failure'); }), /test-build-failure/);
    assert.equal(JSON.parse(store.db.prepare('SELECT live FROM records WHERE id=?').get(saved.id).live).title, 'Szkic');
    assert.equal(store.db.prepare("SELECT value FROM settings WHERE key='site'").get().value, '/test/release-1');
    store.restore(actor, saved.id, { version: updated.version, restoreVersion: 1 });
    assert.equal(store.records(actor)[0].draft.title, 'Szkic');
    assert.throws(() => store.save(actor, { ...page('rye'), version: 4 }, saved.id), /Brak uprawnienia/);
    store.publication(actor, saved.id, 4, false, () => '/test/release-2');
    assert.equal(store.records(actor)[0].published, false);
  } finally { store.close(); }
});

test('published data safely renders page text, communications and event posters', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-editor-test-'));
  const pilot = await startEditorPilot({ dataDir: directory });
  try {
    const call = async (route, method = 'GET', data, cookie, origin = pilot.origin) => {
      const response = await fetch(pilot.origin + '/api/editor/' + route, { method, headers: { Origin: origin, ...(data ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, ...(data ? { body: JSON.stringify(data) } : {}) });
      return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
    };
    assert.equal((await call('me')).status, 401);
    const root = (await call('login', 'POST', { token: new URL(pilot.bootstrapUrl).hash.slice(8) })).cookie;
    assert(root);
    assert.equal((await call('editors', 'POST', grant('Outside'), root, 'https://example.test')).status, 403);
    const attempts = await Promise.all(Array.from({ length: 10 }, (_, index) => call('editors', 'POST', grant('Concurrent' + index, ['*']), root)));
    assert.equal(attempts.filter((attempt) => attempt.status === 200).length, 3);
    assert.equal(attempts.filter((attempt) => attempt.status === 409).length, 7);
    const editor = attempts.find((attempt) => attempt.status === 200).data;
    const secret = (await call('editors/' + editor.id + '/invite', 'POST', {}, root)).data.token;
    const session = (await call('login', 'POST', { token: secret })).cookie;
    assert.equal((await call('editors', 'GET', undefined, session)).status, 403);
    assert.equal((await call('content', 'POST', page('about'), root)).status, 403);
    const png = await sharp({ create: { width: 120, height: 180, channels: 3, background: '#17458f' } }).png().toBuffer();
    const asset = await call('assets', 'POST', { sectionId: 'events', base64: png.toString('base64') }, session);
    assert.equal(asset.status, 200);
    assert.equal((await fetch(pilot.origin + '/assets/img/editorial-' + asset.data.id + '.webp')).status, 404, 'Draft asset must stay private');
    const event = { type: 'event', sectionId: 'events', title: 'Synthetic event', date: '2027-01-19', time: '19:00', body: 'Synthetic local test only', assetId: asset.data.id, alt: 'Synthetic blue poster', rightsConfirmed: false };
    const saved = (await call('content', 'POST', event, session)).data;
    assert(saved.id);
    assert.equal((await call('content/' + saved.id + '/publish', 'POST', { version: 1 }, session)).status, 400);
    assert.equal((await call('content/' + saved.id, 'PUT', { ...event, rightsConfirmed: true, version: 1 }, session)).status, 200);
    assert.equal((await call('content/' + saved.id + '/publish', 'POST', { version: 2 }, session)).status, 200);
    let response = await fetch(pilot.origin + '/editorial-data.js'); let js = await response.text();
    assert(js.includes('Synthetic event')); assert(!js.includes('@example.test'));
    assert.equal((await fetch(pilot.origin + '/assets/img/editorial-' + asset.data.id + '.webp')).status, 200);
    const duplicate = (await call('content', 'POST', { ...event, title: 'Duplicate poster', rightsConfirmed: true }, session)).data;
    assert.equal((await call('content/' + duplicate.id + '/publish', 'POST', { version: 1 }, session)).status, 409);
    const metadata = await sharp(fs.readFileSync(path.join(directory, 'uploads', asset.data.id + '.webp'))).metadata();
    assert.equal(metadata.format, 'webp'); assert(!metadata.exif);
    const malicious = { ...page('about', '<img src=x onerror=alert(1)>'), body: '</script><script>window.__pwn=1</script>' };
    const p = (await call('content', 'POST', malicious, session)).data;
    assert.equal((await call('content/' + p.id + '/publish', 'POST', { version: 1 }, session)).status, 200);
    js = await (await fetch(pilot.origin + '/editorial-data.js')).text(); assert(!js.includes('</script>'));
    const ctx = vm.createContext({ window: {} }); vm.runInContext(js, ctx); vm.runInContext(fs.readFileSync(path.join(appDir, 'editorial.js'), 'utf8'), ctx);
    assert.equal(ctx.window.RCS_EDITORIAL.entries().length, 2);
    assert.equal((await call('content/' + saved.id + '/unpublish', 'POST', { version: 3 }, session)).status, 200);
    assert.equal((await fetch(pilot.origin + '/assets/img/editorial-' + asset.data.id + '.webp')).status, 404, 'Withdrawn asset must not remain served');
    for (const file of ['editor.sqlite', 'uploads/' + asset.data.id + '.webp', 'manager-access.txt', '../manager-access.txt']) assert.equal((await fetch(pilot.origin + '/' + file)).status, 404);
    const invalidHost = await new Promise((resolve) => { const request = http.get(pilot.origin, { headers: { Host: 'example.test' } }, (response) => { response.resume(); response.on('end', () => resolve(response.statusCode)); }); request.on('error', () => resolve(0)); });
    assert.equal(invalidHost, 403);
    await call('editors/' + editor.id, 'PUT', { ...grant('Concurrent0', ['events']), email: editor.email }, root);
    assert.equal((await call('content', 'GET', undefined, session)).status, 401);
    const limitedToken = (await call('editors/' + editor.id + '/invite', 'POST', {}, root)).data.token;
    const limitedSession = (await call('login', 'POST', { token: limitedToken })).cookie;
    assert.equal((await call('content', 'POST', { ...page('rye'), role: 'manager', sections: ['*'] }, limitedSession)).status, 403);
    assert.equal((await call('content/' + p.id + '/publish', 'POST', { version: 2 }, limitedSession)).status, 403);
    assert((await call('content', 'GET', undefined, limitedSession)).data.records.every((record) => record.sectionId === 'events'));
    await call('editors/' + editor.id, 'DELETE', undefined, root);
    assert.equal((await call('content', 'GET', undefined, limitedSession)).status, 401);
    assert.equal(editorCatalog(appDir).length, 45);
  } finally {
    await pilot.close();
    const resolved = path.resolve(directory);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir())); assert(path.basename(resolved).startsWith('rcs-editor-test-'));
    fs.rmSync(resolved, { recursive: true, force: true });
  }
});

test('restart refreshes the application while retaining live content, grants and private drafts', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-editor-restart-'));
  let pilot;
  try {
    pilot = await startEditorPilot({ dataDir: directory });
    const editor = pilot.store.grant(manager, grant('Persistent', ['*']));
    const actor = pilot.store.actor(pilot.store.redeem(pilot.store.invite(manager, editor.id)));
    const live = pilot.store.save(actor, page('about', 'Persistent publication'));
    pilot.store.db.prepare('UPDATE records SET live=draft WHERE id=?').run(live.id);
    pilot.store.save(actor, page('rye', 'Private unpublished draft'));
    const old = pilot.store.db.prepare("SELECT value FROM settings WHERE key='site'").get().value;
    await pilot.close(); pilot = null;
    pilot = await startEditorPilot({ dataDir: directory });
    assert.notEqual(pilot.store.db.prepare("SELECT value FROM settings WHERE key='site'").get().value, old);
    const data = await (await fetch(pilot.origin + '/editorial-data.js')).text();
    assert(data.includes('Persistent publication')); assert(!data.includes('Private unpublished draft'));
    assert.equal(pilot.store.roster().filter((item) => item.active).length, 1);
    assert.equal(pilot.store.records(manager).length, 2);
    assert.equal(await (await fetch(pilot.origin + '/editor.js')).text(), fs.readFileSync(path.join(appDir, 'editor.js'), 'utf8'));
  } finally {
    if (pilot) await pilot.close();
    assert.equal(path.dirname(path.resolve(directory)), path.resolve(os.tmpdir())); assert(path.basename(directory).startsWith('rcs-editor-restart-'));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
