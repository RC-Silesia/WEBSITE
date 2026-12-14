import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

export const MAX_EDITORS = 3;
export class EditorError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new EditorError(status, message); };
export const digest = (text) => createHash('sha256').update(text).digest('hex');
export const token = () => randomBytes(32).toString('base64url');
const text = (value, limit, required = true) => {
  if (typeof value !== 'string' || value.length > limit || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value) || (required && !value.trim())) fail(400, 'Niepoprawna treść pola.');
  return value.trim();
};

export class EditorStore {
  constructor(file, sections) {
    this.sections = sections;
    this.ids = new Set(sections.map((item) => item.id));
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS editors(id TEXT PRIMARY KEY, name TEXT, email TEXT UNIQUE, sections TEXT, active INTEGER, version INTEGER);
      CREATE TABLE IF NOT EXISTS credentials(hash TEXT PRIMARY KEY, editor TEXT, expires INTEGER);
      CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, role TEXT, editor TEXT, version INTEGER, expires INTEGER);
      CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, section TEXT, version INTEGER, draft TEXT, live TEXT);
      CREATE TABLE IF NOT EXISTS revisions(id INTEGER PRIMARY KEY, record TEXT, version INTEGER, data TEXT, actor TEXT, at TEXT);
      CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, section TEXT, width INTEGER, height INTEGER, hash TEXT);
      CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, actor TEXT, action TEXT, subject TEXT, at TEXT);
      CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);`);
  }
  transaction(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try { const result = fn(); this.db.exec('COMMIT'); return result; }
    catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
  log(actor, action, subject) { this.db.prepare('INSERT INTO audit(actor,action,subject,at) VALUES(?,?,?,?)').run(actor, action, subject, new Date().toISOString()); }
  manager(actor) { if (actor?.role !== 'manager') fail(403, 'Tylko osoba nadająca uprawnienia.'); }
  allowed(actor, section) { return actor?.role === 'editor' && (actor.sections.includes('*') || actor.sections.includes(section)); }
  requireScope(actor, section) { if (!this.allowed(actor, section)) fail(403, 'Brak uprawnienia do tej zakładki.'); }
  roster() { return this.db.prepare('SELECT * FROM editors ORDER BY active DESC,name').all().map((row) => ({ ...row, sections: JSON.parse(row.sections), active: Boolean(row.active) })); }
  grant(actor, input, id) {
    this.manager(actor);
    const name = text(input.name, 120), email = text(input.email, 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Niepoprawny adres e-mail.');
    const scopes = input.sections;
    if (!Array.isArray(scopes) || !scopes.length || scopes.length > this.ids.size || new Set(scopes).size !== scopes.length || scopes.some((scope) => scope !== '*' && !this.ids.has(scope)) || (scopes.includes('*') && scopes.length !== 1)) fail(400, 'Wybierz całą stronę albo istniejące zakładki.');
    return this.transaction(() => {
      const old = id && this.db.prepare('SELECT * FROM editors WHERE id=?').get(id);
      if (id && !old) fail(404, 'Nie ma takiej osoby.');
      const duplicate = this.db.prepare('SELECT id FROM editors WHERE email=?').get(email);
      if (duplicate && duplicate.id !== id) fail(409, 'Ta osoba ma już wpis; zmień jej istniejące uprawnienia.');
      const seats = this.db.prepare('SELECT COUNT(*) AS n FROM editors WHERE active=1 AND id<>?').get(id || '').n;
      if (seats >= MAX_EDITORS) fail(409, 'Limit wynosi trzy aktywne osoby dla całej strony, łącznie dla wszystkich zakładek.');
      id ||= randomUUID();
      this.db.prepare('INSERT INTO editors VALUES(?,?,?,?,1,1) ON CONFLICT(id) DO UPDATE SET name=excluded.name,email=excluded.email,sections=excluded.sections,active=1,version=editors.version+1').run(id, name, email, JSON.stringify(scopes));
      this.db.prepare('DELETE FROM credentials WHERE editor=?').run(id);
      this.log(actor.id, 'grant', id);
      return this.roster().find((row) => row.id === id);
    });
  }
  revoke(actor, id) {
    this.manager(actor);
    return this.transaction(() => {
      if (!this.db.prepare('SELECT id FROM editors WHERE id=?').get(id)) fail(404, 'Nie ma takiej osoby.');
      this.db.prepare('UPDATE editors SET active=0,version=version+1 WHERE id=?').run(id);
      this.db.prepare('DELETE FROM credentials WHERE editor=?').run(id);
      this.db.prepare('DELETE FROM sessions WHERE editor=?').run(id);
      this.log(actor.id, 'revoke', id);
    });
  }
  invite(actor, id) {
    this.manager(actor);
    const editor = this.db.prepare('SELECT * FROM editors WHERE id=? AND active=1').get(id);
    if (!editor) fail(404, 'Nie ma aktywnego upoważnienia.');
    const secret = token();
    this.transaction(() => {
      this.db.prepare('DELETE FROM credentials WHERE editor=?').run(id);
      this.db.prepare('DELETE FROM sessions WHERE editor=?').run(id);
      this.db.prepare('INSERT INTO credentials VALUES(?,?,?)').run(digest(secret), id, Date.now() + 3600000);
      this.log(actor.id, 'invite', id);
    });
    return secret;
  }
  session(role, editor = null, version = 0) {
    const secret = token();
    this.db.prepare('INSERT INTO sessions VALUES(?,?,?,?,?)').run(digest(secret), role, editor, version, Date.now() + 8 * 3600000);
    return secret;
  }
  redeem(secret) {
    return this.transaction(() => {
      const credential = this.db.prepare('SELECT * FROM credentials WHERE hash=? AND expires>?').get(digest(secret), Date.now());
      if (!credential) fail(401, 'Link wygasł lub został już wykorzystany.');
      const editor = this.db.prepare('SELECT * FROM editors WHERE id=? AND active=1').get(credential.editor);
      if (!editor) fail(401, 'Upoważnienie cofnięto.');
      this.db.prepare('DELETE FROM credentials WHERE hash=?').run(digest(secret));
      return this.session('editor', editor.id, editor.version);
    });
  }
  actor(secret) {
    if (typeof secret !== 'string' || !/^[\w-]{43}$/.test(secret)) fail(401, 'Zaloguj się do redakcji.');
    const session = this.db.prepare('SELECT * FROM sessions WHERE hash=? AND expires>?').get(digest(secret), Date.now());
    if (!session) fail(401, 'Sesja wygasła.');
    if (session.role === 'manager') return { id: 'local-manager', role: 'manager' };
    const row = this.db.prepare('SELECT * FROM editors WHERE id=? AND active=1 AND version=?').get(session.editor, session.version);
    if (!row) fail(401, 'Uprawnienia zmieniono; potrzebny nowy link dostępu.');
    return { id: row.id, role: 'editor', name: row.name, sections: JSON.parse(row.sections) };
  }
  validate(input) {
    if (!input || !this.ids.has(input.sectionId) || !['page', 'event', 'communication'].includes(input.type)) fail(400, 'Niepoprawny dział lub rodzaj treści.');
    if (input.type === 'event' && input.sectionId !== 'events') fail(400, 'Wydarzenia należą do kalendarium.');
    if (input.type === 'communication' && input.sectionId !== 'news') fail(400, 'Komunikaty klubowe należą do Aktualności.');
    const entry = { type: input.type, sectionId: input.sectionId, title: text(input.title, 180), summary: text(input.summary || '', 500, false), body: text(input.body || '', 12000, false) };
    if (input.type === 'event') {
      const date = text(input.date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) fail(400, 'Niepoprawna data.');
      const time = text(input.time || '', 5, false);
      if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) fail(400, 'Niepoprawna godzina.');
      Object.assign(entry, { date, time, location: text(input.location || '', 300, false) });
    }
    if (input.assetId) {
      const asset = this.db.prepare('SELECT * FROM assets WHERE id=? AND section=?').get(input.assetId, input.sectionId);
      if (!asset) fail(400, 'Nie ma obrazu przypisanego do tego działu.');
      Object.assign(entry, { assetId: asset.id, alt: text(input.alt, 500), caption: text(input.caption || '', 500, false), rightsConfirmed: input.rightsConfirmed === true });
    }
    return entry;
  }
  records(actor) {
    return this.db.prepare('SELECT * FROM records ORDER BY rowid DESC').all().filter((row) => actor.role === 'manager' || this.allowed(actor, row.section))
      .map((row) => ({ id: row.id, sectionId: row.section, version: row.version, draft: JSON.parse(row.draft), published: Boolean(row.live), history: this.db.prepare('SELECT version,at FROM revisions WHERE record=? ORDER BY id DESC LIMIT 50').all(row.id) }));
  }
  save(actor, input, id) {
    const entry = this.validate(input);
    this.requireScope(actor, entry.sectionId);
    return this.transaction(() => {
      const old = id && this.db.prepare('SELECT * FROM records WHERE id=?').get(id);
      if (id && !old) fail(404, 'Nie ma takiego wpisu.');
      if (old) { this.requireScope(actor, old.section); if (old.section !== entry.sectionId || old.version !== input.version) fail(409, 'Wpis zmienił się w innej sesji. Odśwież listę.'); }
      if (!old && this.db.prepare('SELECT COUNT(*) AS n FROM records').get().n >= 500) fail(409, 'Osiągnięto limit wpisów lokalnego pilotażu.');
      if (entry.type === 'page' && this.db.prepare("SELECT id FROM records WHERE section=? AND id<>? AND json_extract(draft,'$.type')='page'").get(entry.sectionId, id || '')) fail(409, 'Ta zakładka ma już szkic. Wybierz go z listy.');
      id ||= randomUUID();
      const version = (old?.version || 0) + 1;
      const data = JSON.stringify(entry);
      this.db.prepare('INSERT INTO records VALUES(?,?,?,?,NULL) ON CONFLICT(id) DO UPDATE SET version=excluded.version,draft=excluded.draft').run(id, entry.sectionId, version, data);
      this.db.prepare('INSERT INTO revisions(record,version,data,actor,at) VALUES(?,?,?,?,?)').run(id, version, data, actor.id, new Date().toISOString());
      this.log(actor.id, 'draft', id);
      return { id, version };
    });
  }
  publication(actor, id, version, live, build) {
    return this.transaction(() => {
      const row = this.db.prepare('SELECT * FROM records WHERE id=?').get(id);
      if (!row) fail(404, 'Nie ma takiego wpisu.');
      this.requireScope(actor, row.section);
      if (row.version !== version) fail(409, 'Odśwież wpis przed publikacją.');
      const draft = JSON.parse(row.draft);
      if (live && draft.assetId && !draft.rightsConfirmed) fail(400, 'Potwierdź dopuszczenie obrazu do publikacji.');
      if (live && draft.assetId) {
        const hash = this.db.prepare('SELECT hash FROM assets WHERE id=?').get(draft.assetId)?.hash;
        const related = this.db.prepare('SELECT r.section FROM records r JOIN assets a ON a.id=json_extract(r.live,\'$.assetId\') WHERE r.live IS NOT NULL AND r.id<>? AND a.hash=?').all(id, hash);
        if (related.some((item) => item.section === row.section) || new Set(related.map((item) => item.section)).size >= 3) fail(409, 'Ten obraz jest już opublikowany w tej zakładce albo osiągnął limit trzech działów.');
      }
      this.db.prepare('UPDATE records SET live=?,version=version+1 WHERE id=?').run(live ? row.draft : null, id);
      const entries = this.db.prepare('SELECT id,live FROM records WHERE live IS NOT NULL').all().map((item) => ({ id: item.id, ...JSON.parse(item.live) }));
      const directory = build(entries);
      this.db.prepare("INSERT INTO settings VALUES('site',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(directory);
      this.log(actor.id, live ? 'publish' : 'unpublish', id);
    });
  }
  restore(actor, id, input) {
    const row = this.db.prepare('SELECT * FROM records WHERE id=?').get(id);
    if (!row) fail(404, 'Nie ma takiego wpisu.');
    this.requireScope(actor, row.section);
    const revision = this.db.prepare('SELECT data FROM revisions WHERE record=? AND version=?').get(id, input.restoreVersion);
    if (!revision) fail(404, 'Nie ma takiej wersji.');
    return this.save(actor, { ...JSON.parse(revision.data), version: input.version }, id);
  }
  close() { this.db.close(); }
}
