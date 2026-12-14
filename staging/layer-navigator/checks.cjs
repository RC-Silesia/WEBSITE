const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = __dirname;
const storage = { getItem: () => null, setItem() {}, removeItem() {} };
const context = vm.createContext({
  window: { addEventListener() {} },
  document: { addEventListener() {} },
  localStorage: storage,
  sessionStorage: storage,
  console,
  URL,
  Intl
});
for (const name of ['security.js', 'rotary-ri-news-data.js', 'rotary-updates-data.js', 'materials.js', 'club-content.js', 'feature-data.js', 'planting-data.js', 'planting-map.js', 'navigation.js', 'experience.js', 'interactive.js', 'organization.js', 'rotary-updates.js', 'editorial-data.js', 'editorial.js', 'release.js', 'app.js']) {
  new vm.Script(fs.readFileSync(path.join(root, name), 'utf8'), { filename: name }).runInContext(context);
}
const evaluate = (code) => vm.runInContext(code, context);
const renderFeature = (id) => evaluate(`window.RCS_CLUB.renderLead(${JSON.stringify(id)}, escapeHtml) + window.RCS_UPDATES.render(${JSON.stringify(id)}, escapeHtml, window.RCS_INTERACTIVE.render(${JSON.stringify(id)}, state, escapeHtml, window.RCS_ORGANIZATION.render(${JSON.stringify(id)}, escapeHtml, window.RCS_CLUB.render(${JSON.stringify(id)}, state, escapeHtml))))`);
const nodes = evaluate('Array.from(nodeIndex.values())');
for (const id of ['rye', 'rotaract', 'rotary', 'gallery', 'events', 'support', 'newsletter', 'international']) {
  assert(nodes.some((n) => n.id === id), `Missing section: ${id}`);
}
assert(!nodes.some((n) => n.id === 'universal-t1-foundation'), 'Operator section must remain hidden');
const rootLinks = nodes.flatMap((n) => n.actions || []).filter((a) => /^https:\/\/rc-silesia.github.io\/WEBSITE\/?$/.test(a.href || ''));
assert.equal(rootLinks.length, 0, 'No links to the simplified card');
for (const n of nodes) for (const action of n.actions || []) {
  if (action.nodeId) assert(nodes.some((target) => target.id === action.nodeId), `Invalid node link: ${action.nodeId}`);
  assert(!/^https:\/\/rc-silesia\.github\.io\/WEBSITE\/(?:staging\/(?:index\.html)?|index\.html|mlodziez-(?:wymiana|rotaract)\.html|newsletter-preview\.html)?(?:#|$)/.test(action.href || ''), `Old UI action in ${n.id}`);
}
assert.equal(evaluate('window.RCS_CLUB.eventStatus("2026-06-25", new Date("2026-06-24T12:00:00Z"))'), 'upcoming');
assert.equal(evaluate('window.RCS_CLUB.eventStatus("2026-06-25", new Date("2026-06-25T12:00:00Z"))'), 'current');
assert.equal(evaluate('window.RCS_CLUB.eventStatus("2026-06-25", new Date("2026-06-26T12:00:00Z"))'), 'ended');
assert.equal(evaluate('window.RCS_CLUB.eventStatus("2026-06-25", new Date("2026-06-24T22:30:00Z"))'), 'current', 'Warsaw date boundary');
const photoSections = new Map();
for (const n of nodes) {
  const html = renderFeature(n.id);
  const images = Array.from(html.matchAll(/<img src="([^"]+)"/g), (match) => match[1]);
  assert.equal(new Set(images).size, images.length, `Duplicate photo within ${n.id}`);
  for (const image of images) {
    assert(fs.existsSync(path.join(root, image)), `Missing image: ${image}`);
    if (!photoSections.has(image)) photoSections.set(image, new Set());
    photoSections.get(image).add(n.id);
  }
}
for (const slide of context.window.RCS_INTERACTIVE.safeSlides()) {
  assert((slide.image ? 1 : 0) + (slide.gallery?.length || 0) <= 1, 'One photograph per carousel slide');
  assert(nodes.some((n) => n.id === context.window.RCS_INTERACTIVE.carouselTarget(slide)[0]), 'Carousel target must be an existing full section');
  for (const image of [slide.image, ...(slide.gallery || [])].filter(Boolean)) {
    const src = `assets/img/${image.src.split('/').pop()}`;
    assert(fs.existsSync(path.join(root, src)), `Missing carousel image: ${src}`);
    if (!photoSections.has(src)) photoSections.set(src, new Set());
    photoSections.get(src).add('home');
  }
}
for (const [image, sections] of photoSections) assert(sections.size <= 3, `${image} repeated across ${sections.size} sections`);
const data = context.window.RCS_MATERIALS;
for (const item of data.documents) assert(fs.existsSync(path.join(root, item.href)), `Missing document: ${item.href}`);
assert(fs.existsSync(path.join(root, data.video)), 'Missing video');
const eventsHtml = evaluate('window.RCS_CLUB.render("events", state, escapeHtml)');
assert(eventsHtml.indexOf('2026-06-25') < eventsHtml.indexOf('2024-11-23'), 'Newest events must precede oldest');
assert(!eventsHtml.includes('do zatwierdzenia</span>'), 'No editorial state in date status badges');
assert(evaluate('window.RCS_CLUB.render("rye", state, escapeHtml)').includes('raymundo-farewell-event-poster'));
assert(evaluate('window.RCS_CLUB.render("events", {...state, eventFilter:"upcoming"}, escapeHtml)').includes('role="status"'));
assert(evaluate('window.RCS_CLUB.render("gallery", {...state, galleryCategory:"rye"}, escapeHtml)').includes('rye-international-group-flags'));
assert.equal(evaluate('window.RCS_CLUB.resolveNodeId("mlodziez")'), 'rye');
assert.equal(evaluate('window.RCS_CLUB.resolveNodeId("planet")'), 'rotary-for-planet');
assert.equal(context.window.RCS_FEATURE_DATA.contactTopics.length, 9);
assert.equal(Object.keys(context.window.RCS_FEATURE_DATA.contactGroups).length, 8);
assert(renderFeature('contact').includes('data-local-form="contact"'));
const meetingAction = nodes.find((n) => n.id === 'about-meetings').actions.find((action) => action.label === 'Zapytaj o spotkanie');
assert.equal(meetingAction.nodeId, 'contact-meeting');
assert(!meetingAction.href, 'Meeting inquiry must stay on the site');
for (const id of ['contact', 'contact-meeting']) {
  const html = renderFeature(id);
  assert(html.includes('data-email-method="gmail"'));
  assert(html.includes('data-email-method="outlook"'));
  assert(html.includes('data-copy-email'));
  assert(html.includes('Aplikacja pocztowa w systemie'));
}
assert(renderFeature('contact').includes('data-contact-panel="planet-location"'));
assert(renderFeature('support').includes('data-local-form="membership"'));
assert(renderFeature('support').includes('data-local-form="event"'));
assert(renderFeature('support').includes('data-local-form="donation"'));
assert(renderFeature('formal-data').includes('39 1600 1462 1773 3412 1000 0001'));
assert(renderFeature('home').includes('data-carousel-stage'));
assert(renderFeature('home').includes('rotary-service-handover-2026-06-25'));
assert.equal(evaluate('window.RCS_INTERACTIVE.titleFor("membership", {"membership-person":"Osoba testowa", "membership-period":"Kwartał", "membership-fee":"Składka członkowska"})'), 'Składka członkowska — Osoba testowa — Kwartał');
for (const id of ['news', 'policies', 'media', 'privacy', 'planting-standard', 'planting-registry']) assert(nodes.some((n) => n.id === id));
assert.equal(evaluate('window.RCS_CLUB.resolveNodeId("polityki-standardy")'), 'policies');
assert.equal(evaluate('window.RCS_CLUB.resolveNodeId("social-hub")'), 'media');
assert.equal(evaluate('window.RCS_CLUB.resolveNodeId("dane")'), 'formal-data');
assert.equal((renderFeature('media').match(/data-media-tab=/g) || []).length, 6);
assert(renderFeature('planting-registry').includes('dane demonstracyjne'));
assert(renderFeature('planting-standard').includes('data-contact-topic="planet-location"'));
assert(!renderFeature('policies').includes('<p>Status: przyjęta przez Zarząd'));
assert(renderFeature('formal-board').includes('Walne Zgromadzenie'));
assert.equal(new Set(nodes.map((n) => n.id)).size, nodes.length);
for (const fields of Object.values(context.window.RCS_FEATURE_DATA.contactGroups)) {
  for (const field of fields) assert(renderFeature('contact').includes(`name="${evaluate(`escapeHtml(${JSON.stringify(field.name)})`)}"`), `Missing topic field: ${field.name}`);
}
assert.equal(evaluate('window.RCS_INTERACTIVE.swipeStep({x:200,y:100,time:0}, {x:100,y:105,time:200})'), 1);
assert.equal(evaluate('window.RCS_INTERACTIVE.swipeStep({x:100,y:100,time:0}, {x:200,y:105,time:200})'), -1);
assert.equal(evaluate('window.RCS_INTERACTIVE.swipeStep({x:100,y:100,time:0}, {x:110,y:200,time:200})'), 0);
assert.equal(evaluate('window.RCS_INTERACTIVE.swipeStep({x:100,y:100,time:0}, {x:200,y:100,time:1000})'), 0);
assert(evaluate('window.RCS_CLUB.render("events", {...state, eventType:"proposal"}, escapeHtml)').includes('data-contact-topic="meeting-topic"'));
assert.equal((evaluate('window.RCS_CLUB.render("events", {...state, eventType:"milestone"}, escapeHtml)').match(/class="event-item"/g) || []).length, 1);
assert.equal(context.window.RCS_PLANTING_DATA.records.length, 0, 'No invented production coordinates');
assert.equal(context.window.RCS_MAP.publicRecords(context.window.RCS_PLANTING_DATA).length, 0);
const validMapRecord = { id: 'TEST-ONLY-1', label: 'Synthetic unit fixture', status: 'planned', publicationStatus: 'approved', location: { lat: 0, lng: 0 }, evidenceUrl: 'https://example.test/evidence' };
assert.equal(context.window.RCS_MAP.publicRecords({ records: [validMapRecord] }).length, 1);
assert.equal(context.window.RCS_MAP.publicRecords({ records: [validMapRecord, validMapRecord] }).length, 1);
for (const mutation of [{ publicationStatus: 'draft' }, { evidenceUrl: 'javascript:alert(1)' }, { evidenceUrl: '' }, { location: { lat: 100, lng: 0 } }, { location: { lat: '0', lng: '0' } }, { status: 'unverified' }]) {
  assert.equal(context.window.RCS_MAP.publicRecords({ records: [{ ...validMapRecord, ...mutation }] }).length, 0, `Map rejects ${JSON.stringify(mutation)}`);
}
assert(renderFeature('planting-registry').includes('data-load-map'));
assert(!renderFeature('planting-registry').includes('<iframe'));
assert.equal(context.window.RCS_MAP.safeEvidenceHref('http://example.test/file'), '');
const sourceRoutes = {
  'o-klubie': 'about', rotary: 'rotary', 'zasady-rotary': 'rotary-principles',
  czlonkostwo: 'membership', obszary: 'projects', planet: 'rotary-for-planet',
  galeria: 'gallery', mlodziez: 'rye', partnerstwa: 'partners', wladze: 'formal-board',
  aktualnosci: 'news', spotkania: 'events', dane: 'formal-data', dokumenty: 'documents-policies',
  'polityki-standardy': 'policies', wsparcie: 'support', 'social-hub': 'media', kontakt: 'contact'
};
for (const [source, target] of Object.entries(sourceRoutes)) {
  assert.equal(context.window.RCS_CLUB.resolveNodeId(source), target, `Source alias ${source}`);
  assert(nodes.some((n) => n.id === target), `Missing route ${target}`);
  for (const entry of ['', 'index.html', 'staging/', 'staging/index.html']) {
    assert.equal(context.window.RCS_ORGANIZATION.sourceHref(`https://rc-silesia.github.io/WEBSITE/${entry}#${source}`), `#${target}`);
  }
}
assert.equal(context.window.RCS_ORGANIZATION.sourceHref('https://rc-silesia.github.io/WEBSITE/mlodziez-wymiana.html'), '#rye');
assert.equal(context.window.RCS_ORGANIZATION.sourceHref('https://rc-silesia.github.io/WEBSITE/mlodziez-rotaract.html'), '#rotaract');
assert.equal(context.window.RCS_ORGANIZATION.sourceHref('https://rc-silesia.github.io/WEBSITE/newsletter-preview.html'), '#newsletter');
assert.equal(context.window.RCS_ORGANIZATION.sourceHref('https://example.test/WEBSITE/index.html#planet'), 'https://example.test/WEBSITE/index.html#planet', 'Do not hijack unrelated sites');
assert.equal(context.window.RCS_ORGANIZATION.sourceHref('https://rc-silesia.github.io/WEBSITE/privacy.html'), 'https://rc-silesia.github.io/WEBSITE/privacy.html', 'Keep the actual correspondence policy document');
assert(!context.window.RCS_CLUB.newsletterDocument(evaluate('escapeHtml')).includes('staging/index.html'));
assert.equal((renderFeature('projects').match(/data-area-tab=/g) || []).length, 7);
assert.equal(context.window.RCS_INTERACTIVE.safeSlides().length, 10);
assert.equal(context.window.RCS_INTERACTIVE.safeSlides()[0].id, 'service-handover-poster');
assert.equal(context.window.RCS_INTERACTIVE.safeSlides()[1].id, 'raymundo-farewell-poster');
assert.equal(context.window.RCS_INTERACTIVE.safeSlides().filter((slide) => slide.sourceSlideId === 'youth-2026').length, 3);
context.window.RCS_INTERACTIVE.route({ dataset: { supportKind: 'donation', supportPurpose: 'planet' } });
assert(renderFeature('support').includes('value="ROTARY for PLANET" selected'));
assert.equal(evaluate('clampAdaptivePositionShift(5, 0)'), 2);
assert.equal(evaluate('clampAdaptivePositionShift(5, 20)'), 8);
assert.equal(evaluate('state.analyticsSettings.enabled'), false);
assert.equal(evaluate('state.demographicSettings.enabled'), false);
evaluate('trackUxEvent({eventType:"node_view", nodeId:"home"})');
assert.equal(evaluate('state.analyticsAggregate'), null, 'No analytics collection without opt-in');
assert.equal(evaluate('getRequiredAuthorityTiers("legal-obligation").join(",")'), 'primary-law,official-government');
assert(evaluate('buildMockRagAnswer(nodeIndex.get("statute"), getPrimaryWorkflowTemplateForNode(nodeIndex.get("statute")), [], "checklist", []).answer.includes("Brakuje źródeł")'));
for (const n of nodes) {
  const html = renderFeature(n.id);
  for (const match of html.matchAll(/data-node-id="([^"]+)"/g)) assert(nodes.some((target) => target.id === match[1]), `Rendered link ${n.id} -> ${match[1]}`);
  assert(!/href="https:\/\/rc-silesia.github.io\/WEBSITE\/(?:index.html)?(?:"|#)/.test(html), `Rendered visiting-card link in ${n.id}`);
}
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(index.includes('content="noindex,nofollow,noarchive"'));
assert(index.includes('Content-Security-Policy'));
assert(!index.includes('application/ld+json'));
assert(index.includes('property="og:image"'));
assert(!index.includes('class="brand-product">Layer Navigator'));
assert(index.includes('class="club-navigation"'));
assert(index.indexOf('id="contentView"') < index.indexOf('id="frequentSection"'));
assert(index.includes('<details id="frequentSection"'));
for (const id of ['rye', 'rotary-for-planet']) {
  assert(context.window.RCS_CLUB.renderLead(id, evaluate('escapeHtml')).includes('class="media-lead"'));
}
assert(fs.readFileSync(path.join(root, 'robots.txt'), 'utf8').includes('Disallow: /'));
const navigationStorage = new Map();
const locationMock = { pathname: '/index.html', hash: '#home' };
const historyMock = { state: null, stack: [], backCount: 0,
  replaceState(state, unused, hash) { this.state = state; locationMock.hash = hash; },
  pushState(state, unused, hash) { this.stack.push(state); this.replaceState(state, unused, hash); },
  back() { this.backCount++; }
};
const navContext = vm.createContext({ window: {}, location: locationMock, history: historyMock,
  sessionStorage: { getItem: (key) => navigationStorage.get(key) || null, setItem: (key, value) => navigationStorage.set(key, value) }
});
new vm.Script(fs.readFileSync(path.join(root, 'navigation.js'), 'utf8')).runInContext(navContext);
const nav = navContext.window.RCS_NAV;
nav.initialize();
assert.equal(historyMock.scrollRestoration, 'manual');
assert.equal(nav.commit('home', { initial: true }).depth, 0);
assert.equal(nav.commit('events', {}).depth, 1);
assert.equal(nav.commit('events', {}).depth, 1, 'Same route must not add history');
assert.equal(nav.commit('contact', {}).depth, 2);
assert.equal(nav.commit('contact', { initial: true }).restoreScroll, true, 'Reload keeps owned history');
nav.saveScroll('events', 400);
assert.equal(nav.readScroll('events'), 400);
nav.saveScroll('events', -10);
assert.equal(nav.readScroll('events'), 0);
nav.saveScroll('events', NaN);
assert.equal(nav.readScroll('events'), 0);
nav.back();
assert.equal(historyMock.backCount, 1);
historyMock.state = { kind: 'foreign', depth: 10 };
assert.equal(nav.commit('home', { fromBrowser: true }).depth, 0);
nav.back();
assert.equal(historyMock.backCount, 1, 'Header Back must not leave the local app from its initial entry');
assert.equal(nav.entryDepth({ kind: 'rcs-navigator', nodeId: 'home', pathname: '/other.html', depth: 9 }, 'home', '/index.html'), 0);
navigationStorage.set('rcs.navigator.scroll.v1', '{invalid');
assert.equal(nav.readScroll('events'), 0);
console.log(JSON.stringify({ result: 'PASS', nodes: nodes.length, events: data.events.length, photos: photoSections.size, maxPhotoSections: Math.max(...Array.from(photoSections.values(), (sections) => sections.size)), coverage: 'Static integration and deterministic rendering; full carousel catalogue included; browser QA is separate' }, null, 2));
