(function () {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const status = (message) => { $('#status').textContent = message; };
  let state, records = [], current, previewUrl;
  async function api(route, method = 'GET', data) {
    const response = await fetch('./api/editor/' + route, { method, credentials: 'same-origin', headers: data ? { 'Content-Type': 'application/json' } : {}, ...(data ? { body: JSON.stringify(data) } : {}) });
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Panel wymaga usługi redakcyjnej. Statyczny hosting nie obsługuje kont ani publikacji.');
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Operacja nie powiodła się.');
    return result;
  }
  const command = (label, action) => {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
    button.addEventListener('click', () => run(action)); return button;
  };
  async function run(action) {
    try { await action(); } catch (error) { status(error.message); }
  }
  function inviteLink(secret) {
    $('#invite-url').value = new URL('./editor.html#access=' + encodeURIComponent(secret), location.href).href;
    $('#invite').hidden = false;
    status('Nowy link jednorazowy jest ważny godzinę. Poprzedni link i sesje tej osoby unieważniono. Link nie został wysłany e-mailem.');
  }
  async function roster() {
    const result = await api('editors');
    const active = result.editors.filter((editor) => editor.active).length;
    $('#seats').textContent = `Aktywne osoby: ${active} / 3. Limit jest wspólny dla całej strony, niezależnie od liczby przypisanych zakładek.`;
    $('#roster').replaceChildren();
    for (const editor of result.editors) {
      const section = document.createElement('section'), heading = document.createElement('h3'), note = document.createElement('p'), actions = document.createElement('div');
      heading.textContent = editor.name + (editor.active ? '' : ' · upoważnienie cofnięte');
      note.textContent = editor.email + ' · ' + (editor.sections.includes('*') ? 'Cała strona' : editor.sections.map((id) => state.sections.find((item) => item.id === id)?.label || id).join(', '));
      actions.className = 'commands';
      actions.append(command('Zmień zakres', () => {
        const form = $('#grant'); form.elements.id.value = editor.id; form.elements.name.value = editor.name; form.elements.email.value = editor.email;
        form.elements.all.checked = editor.sections.includes('*');
        form.querySelectorAll('[name="scope"]').forEach((input) => { input.checked = editor.sections.includes(input.value); input.disabled = form.elements.all.checked; });
        $('#grant-title').textContent = 'Upoważnienie: ' + editor.name; form.elements.name.focus();
      }));
      if (editor.active) actions.append(command('Nowy link dostępu', async () => inviteLink((await api('editors/' + editor.id + '/invite', 'POST', {})).token)), command('Cofnij upoważnienie', async () => {
        if (!confirm('Cofnąć upoważnienie ' + editor.name + '? Aktywne sesje zostaną unieważnione.')) return;
        await api('editors/' + editor.id, 'DELETE'); await roster(); status('Upoważnienie cofnięte.');
      }));
      section.append(heading, note, actions); $('#roster').append(section);
    }
    $('#audit').replaceChildren();
    for (const entry of (await api('audit')).entries) { const li = document.createElement('li'); li.textContent = `${entry.at} · ${entry.action} · ${entry.subject}`; $('#audit').append(li); }
  }
  function resetContent() {
    current = null; $('#content').reset(); $('#content').elements.version.value = '0'; $('#preview').hidden = true; kinds();
  }
  function kinds() {
    const form = $('#content'), kind = form.elements.type.value;
    $('#event-fields').hidden = kind !== 'event'; form.elements.date.required = kind === 'event';
    const section = kind === 'event' ? 'events' : kind === 'communication' ? 'news' : '';
    if (section) form.elements.sectionId.value = section;
    form.elements.sectionId.disabled = Boolean(section);
  }
  async function contentList() {
    records = (await api('content')).records;
    $('#records').replaceChildren(command('Nowy wpis', resetContent));
    for (const record of records) $('#records').append(command(record.draft.title + (record.published ? ' · opublikowany' : ' · szkic'), () => {
      const form = $('#content'); form.reset(); current = record;
      for (const [key, value] of Object.entries({ ...record.draft, id: record.id, version: record.version })) if (form.elements.namedItem(key)) {
        const field = form.elements.namedItem(key); if (field.type === 'checkbox') field.checked = value === true; else field.value = value;
      }
      $('#history').replaceChildren();
      for (const revision of record.history) { const option = document.createElement('option'); option.value = revision.version; option.textContent = `Wersja ${revision.version} · ${revision.at}`; $('#history').append(option); }
      kinds(); $('#preview').hidden = true; form.elements.title.focus();
    }));
  }
  function input() {
    const form = $('#content'), data = {};
    for (const field of form.elements) if (field.name && field.type !== 'file') data[field.name] = field.type === 'checkbox' ? field.checked : field.value;
    data.version = Number(data.version); return data;
  }
  function preview() {
    const data = input(), root = $('#preview');
    root.querySelector('h3').textContent = data.title; root.querySelector('.summary').textContent = data.summary;
    root.querySelector('.body').textContent = data.body; root.querySelector('.caption').textContent = data.caption;
    const img = root.querySelector('img'), file = $('#content').elements.file.files[0];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    img.hidden = !file && !data.assetId;
    if (file) { previewUrl = URL.createObjectURL(file); img.src = previewUrl; img.alt = data.alt; }
    else if (data.assetId) { img.src = './api/editor/assets/' + encodeURIComponent(data.assetId); img.alt = data.alt; }
    root.hidden = false;
  }
  async function save() {
    const form = $('#content'); if (!form.reportValidity()) return;
    const data = input(), file = form.elements.file.files[0];
    if (file) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) throw new Error('Wybierz PNG, JPEG lub WebP do 8 MB.');
      const bytes = new Uint8Array(await file.arrayBuffer()); let binary = '';
      for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      data.assetId = (await api('assets', 'POST', { sectionId: data.sectionId, base64: btoa(binary) })).id;
    }
    const saved = await api('content' + (data.id ? '/' + data.id : ''), data.id ? 'PUT' : 'POST', data);
    form.elements.id.value = saved.id; form.elements.version.value = saved.version; form.elements.assetId.value = data.assetId || ''; form.elements.file.value = '';
    await contentList(); current = records.find((record) => record.id === saved.id); status('Szkic zapisany. Strona nie została jeszcze zmieniona.');
  }
  async function publish(action) {
    const data = input();
    if (!data.id || !current) throw new Error('Najpierw zapisz szkic.');
    const saved = { ...current.draft };
    if (Object.keys(saved).some((key) => JSON.stringify(saved[key] ?? '') !== JSON.stringify(data[key] ?? '')) || $('#content').elements.file.files.length) throw new Error('Zapisz zmieniony szkic przed publikacją.');
    if (!confirm(action === 'publish' ? 'Opublikować zapisany szkic na stronie lokalnego pilotażu?' : 'Wycofać ten wpis z lokalnego pilotażu?')) return;
    await api('content/' + data.id + '/' + action, 'POST', { version: data.version });
    await contentList(); current = records.find((record) => record.id === data.id); $('#content').elements.version.value = current.version;
    status(action === 'publish' ? 'Opublikowano w lokalnym pilotażu. Nowa treść będzie widoczna po odświeżeniu strony. Publiczna witryna GitHub nie została zmieniona.' : 'Publikację wycofano.');
  }
  async function initialize() {
    state = await api('me'); $('#login').hidden = true; $('#logout').hidden = false;
    const manager = state.actor.role === 'manager'; $('#manager').hidden = !manager; $('#editor').hidden = manager;
    $('#scopes').replaceChildren();
    for (const section of state.sections) {
      const label = document.createElement('label'), box = document.createElement('input'); label.className = 'check';
      box.type = 'checkbox'; box.name = 'scope'; box.value = section.id; label.append(box, document.createTextNode(section.label)); $('#scopes').append(label);
    }
    if (manager) { await roster(); status('Zarządzanie upoważnieniami. Ten dostęp sam w sobie nie uprawnia do redagowania treści.'); }
    else {
      $('#identity').textContent = state.actor.name;
      const select = $('#content').elements.sectionId; select.replaceChildren();
      for (const section of state.sections) { const option = document.createElement('option'); option.value = section.id; option.textContent = section.label; select.append(option); }
      for (const option of $('#content').elements.type.options) option.disabled = option.value === 'event' ? !state.sections.some((section) => section.id === 'events') : option.value === 'communication' ? !state.sections.some((section) => section.id === 'news') : false;
      await contentList(); status('Dostęp wyłącznie do przypisanych zakładek.');
    }
  }
  $('#login').addEventListener('submit', (event) => { event.preventDefault(); run(async () => { await api('login', 'POST', { token: $('#login').elements.token.value }); $('#login').reset(); await initialize(); }); });
  $('#grant').addEventListener('submit', (event) => { event.preventDefault(); run(async () => {
    const form = $('#grant'), id = form.elements.id.value;
    await api('editors' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', { name: form.elements.name.value, email: form.elements.email.value, sections: form.elements.all.checked ? ['*'] : Array.from(form.querySelectorAll('[name="scope"]:checked'), (box) => box.value) });
    form.reset(); await roster(); status('Upoważnienie zapisane. Nowy link dostępu wydaj osobno.');
  }); });
  $('#grant').addEventListener('reset', () => {
    $('#grant').elements.id.value = '';
    $('#grant-title').textContent = 'Dodaj osobę';
    $('#grant').querySelectorAll('[name="scope"]').forEach((box) => { box.disabled = false; });
  });
  $('#grant').elements.all.addEventListener('change', (event) => $('#scopes').querySelectorAll('input').forEach((box) => { box.disabled = event.target.checked; if (event.target.checked) box.checked = false; }));
  $('#content').addEventListener('submit', (event) => { event.preventDefault(); run(save); });
  $('#content').addEventListener('reset', () => {
    current = null;
    const form = $('#content');
    form.elements.id.value = ''; form.elements.assetId.value = ''; form.elements.version.value = '0';
    $('#history').replaceChildren(); $('#preview').hidden = true;
    setTimeout(kinds, 0);
  });
  $('#content').elements.type.addEventListener('change', kinds);
  $('#content').elements.sectionId.addEventListener('change', () => {
    if ($('#content').elements.id.value || $('#content').elements.type.value !== 'page') return;
    const section = state.sections.find((item) => item.id === $('#content').elements.sectionId.value);
    for (const [key, value] of Object.entries({ title: section.label, summary: section.summary, body: section.body })) $('#content').elements.namedItem(key).value = value;
  });
  $('#preview-button').addEventListener('click', preview);
  $('#publish').addEventListener('click', () => run(() => publish('publish')));
  $('#unpublish').addEventListener('click', () => run(() => publish('unpublish')));
  $('#restore').addEventListener('click', () => run(async () => {
    const data = input(); if (!data.id) throw new Error('Wybierz zapisany wpis.');
    await api('content/' + data.id + '/restore', 'POST', { version: data.version, restoreVersion: Number($('#history').value) });
    await contentList(); status('Wersja przywrócona jako szkic. Wybierz wpis z listy przed dalszą edycją.');
  }));
  $('#remove-image').addEventListener('click', () => { const form = $('#content'); form.elements.assetId.value = ''; form.elements.file.value = ''; form.elements.alt.value = ''; form.elements.caption.value = ''; form.elements.rightsConfirmed.checked = false; });
  $('#logout').addEventListener('click', () => run(async () => { await api('logout', 'POST', {}); location.reload(); }));
  $('#copy-invite').addEventListener('click', () => run(async () => { await navigator.clipboard.writeText($('#invite-url').value); status('Link skopiowany. Przekaż go wyłącznie upoważnionej osobie.'); }));
  async function openAccess() {
    const access = new URLSearchParams(location.hash.slice(1)).get('access');
    history.replaceState(null, '', location.pathname);
    if (access) await api('login', 'POST', { token: access });
    await initialize();
  }
  window.addEventListener('hashchange', () => run(openAccess));
  run(openAccess);
})();
