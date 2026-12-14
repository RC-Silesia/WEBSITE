(function () {
  'use strict';
  function entries() {
    return (Array.isArray(window.RCS_EDITORIAL_DATA?.entries) ? window.RCS_EDITORIAL_DATA.entries.slice(0, 500) : []).filter((item) => item &&
      typeof item.id === 'string' && /^[a-f0-9-]{36}$/.test(item.id) && typeof item.sectionId === 'string' && /^[a-z0-9-]+$/.test(item.sectionId) &&
      ['page', 'event', 'communication'].includes(item.type) && typeof item.title === 'string' && item.title.length <= 180 &&
      typeof item.summary === 'string' && item.summary.length <= 500 && typeof item.body === 'string' && item.body.length <= 12000 &&
      (item.type !== 'event' || (item.sectionId === 'events' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isFinite(Date.parse(item.date)) && new Date(item.date).toISOString().slice(0, 10) === item.date)));
  }
  function image(item, e) {
    const img = item.image;
    if (!img || !/^assets\/img\/editorial-[a-f0-9-]{36}\.webp$/.test(img.src) || typeof img.alt !== 'string' || !Number.isInteger(img.width) || !Number.isInteger(img.height) || img.width < 1 || img.height < 1 || img.width > 2400 || img.height > 2400) return '';
    return `<figure class="club-figure"><img src="${e(img.src)}" width="${img.width}" height="${img.height}" alt="${e(img.alt)}" loading="lazy"><figcaption>${e(img.caption || '')}</figcaption></figure>`;
  }
  function extend(nodes) {
    const catalogue = new Map();
    const visit = (list) => list.forEach((node) => { catalogue.set(node.id, node); visit(node.children || []); });
    visit(nodes);
    for (const item of entries()) {
      if (item.type === 'page' && catalogue.has(item.sectionId)) Object.assign(catalogue.get(item.sectionId), { label: item.title, summary: item.summary, body: item.body });
      if (item.type === 'event') window.RCS_MATERIALS.events.push({ ...item, summary: item.body || item.summary, sourceName: 'Redakcja RC Silesia', sourceUrl: '', image: image(item, (value) => String(value)) ? item.image : null });
    }
  }
  function lead(id, e) { return entries().filter((item) => item.type === 'page' && item.sectionId === id).map((item) => image(item, e)).join(''); }
  function render(id, e, existing) {
    const cards = entries().filter((item) => item.type === 'communication' && item.sectionId === id).map((item) => `<article class="rotary-update"><h2>${e(item.title)}</h2>${item.summary ? `<p>${e(item.summary)}</p>` : ''}${image(item, e)}<p class="editorial-text">${e(item.body)}</p></article>`).join('');
    return cards + existing;
  }
  window.RCS_EDITORIAL = { extend, lead, render, entries };
})();
