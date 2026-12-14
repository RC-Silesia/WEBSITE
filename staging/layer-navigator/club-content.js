(function () {
  "use strict";

  const data = window.RCS_MATERIALS;
  const safe = window.RCS_SECURITY;
  const sourceBase = "https://rc-silesia.github.io/WEBSITE/";
  const sourceNote = "Materiały pierwotnego stagingu RC Silesia, pobrane 11.12.2026.";
  const publicationNote = "Materiały przeniesione ze stagingu. Publikacja produkcyjna wymaga akceptacji klubu i potwierdzenia praw do wizerunku, w tym zgód opiekunów osób niepełnoletnich.";
  const internal = (label, nodeId) => ({ label, nodeId });
  const original = (label, hash) => ({ label, href: `${sourceBase}staging/index.html#${hash}` });
  const node = (id, label, summary, body, extra = {}) => ({
    id, label, summary, body, accent: "#17458f", systemPriority: 0.75, sourceNote, ...extra
  });
  const aliases = {
    start: "home", club: "about", "o-klubie": "about", planet: "rotary-for-planet",
    youth: "rye", mlodziez: "rye", galeria: "gallery", spotkania: "events",
    wsparcie: "support", "social-hub": "newsletter", rotary: "rotary",
    dokumenty: "documents-policies", kontakt: "contact", wladze: "formal-board"
  };

  function extend(nodes) {
    const find = (id, list = nodes) => {
      for (const item of list) {
        if (item.id === id) return item;
        const found = find(id, item.children || []);
        if (found) return found;
      }
    };
    Object.assign(find("about"), {
      sourceNote,
      actions: [internal("Wydarzenia i spotkania", "events"), internal("Galeria działań", "gallery"), original("O klubie na stronie źródłowej", "o-klubie")]
    });
    Object.assign(find("about-meetings"), {
      summary: "Zaproszenia, prelekcje i wydarzenia klubowe.",
      body: "Kalendarium obejmuje spotkania z gośćmi, wydarzenia charytatywne, uroczystości klubowe oraz rozpoczęcie programu ROTARY for PLANET. O termin kolejnego spotkania zapytaj klub.",
      sourceNote, actions: [internal("Zobacz wydarzenia", "events"), { ...internal("Zapytaj o spotkanie", "contact-meeting"), primary: true }]
    });
    Object.assign(find("projects-education"), { actions: [internal("Wymiana młodzieży RYE", "rye"), internal("Rotaract", "rotaract")] });
    Object.assign(find("rotary-for-planet"), {
      summary: "Globalna inicjatywa Rotary i lokalne działania ze ŚOB ZS.",
      sourceNote,
      actions: [internal("Wsparcie programu", "support"), internal("Dokumenty programu", "documents-policies"), original("Pełny opis programu", "planet")]
    });
    Object.assign(find("formal-board"), { sourceNote, actions: [original("Władze RC Silesia", "wladze")] });
    Object.assign(find("documents-policies"), { sourceNote, actions: [original("Repozytorium dokumentów", "dokumenty"), original("Polityki i standardy", "polityki-standardy")] });
    Object.assign(find("statute"), {
      sourceNote, actions: [{ label: "Pobierz statut (DOCX, wersja robocza)", href: data.documents[0].href }]
    });
    find("statute").points = find("statute").points.filter((p) => !p.startsWith("O tekst Statutu"));
    Object.assign(find("partners"), { sourceNote, actions: [original("Partnerstwa RC Silesia", "partnerstwa"), internal("Współpraca międzynarodowa", "international")] });
    find("partners").children.push(node("international", "Współpraca międzynarodowa", "Twin Club: Bursa Tophane i RC Silesia.", "Certyfikat Twin Club dokumentuje partnerstwo Rotary Club Bursa Tophane z Dystryktu 2440 w Turcji i Rotary Club Silesia z Dystryktu 2231 w Polsce, datowane 06.06.2026."));
    nodes.splice(1, 0, node("rotary", "Rotary", "Rotary International, Dystrykt 2231 i RC Silesia.", "Rotary łączy kluby działające na rzecz społeczności lokalnych i porozumienia międzynarodowego. RC Silesia należy do polskiego Dystryktu 2231.", {
      actions: [original("Rotary na stronie klubu", "rotary"), internal("Zasady Rotary", "rotary-principles")],
      children: [
        node("rotary-international", "Rotary International", "Międzynarodowa społeczność klubów Rotary.", "Kluby Rotary tworzą międzynarodową sieć współpracy i służby społecznej. Działają lokalnie, a dzięki partnerstwom realizują także inicjatywy ponad granicami.", { actions: [{ label: "Rotary International", href: "https://www.rotary.org/" }] }),
        node("district-2231", "Dystrykt 2231", "Polski dystrykt Rotary.", "Dystrykt 2231 jest polską częścią międzynarodowej struktury Rotary. RC Silesia współpracuje w jego ramach z innymi klubami.", { actions: [{ label: "Rotary Polska", href: "https://rotary.org.pl/" }] })
      ]
    }));
    nodes.push(
      node("rye", "Wymiana młodzieży RYE", "Przyjaźń, rodziny goszczące i spotkania ponad granicami.", "Rotary Youth Exchange łączy młodych ludzi, rodziny goszczące i wolontariuszy Rotary. Program obejmuje wymiany długoterminowe i krótkoterminowe, poznawanie języka i kultury oraz budowanie międzykulturowej przyjaźni.", {
        actions: [internal("Pożegnanie Raymundo w kalendarium", "events"), internal("Rotaract", "rotaract"), { label: "Pełny opis wymiany", href: `${sourceBase}mlodziez-wymiana.html` }, { label: "Program wymiany Rotary Polska", href: "https://youthexchange.rotary.org.pl/" }],
        children: [node("rotaract", "Rotaract", "Projekty społeczne i rozwój młodych dorosłych.", "Kluby Rotaract łączą rozwój, przyjaźń i służbę społeczną. Młodzi dorośli realizują własne projekty, rozwijają kompetencje liderskie i korzystają z międzynarodowej sieci Rotary.", { actions: [{ label: "Więcej o Rotaract", href: `${sourceBase}mlodziez-rotaract.html` }, internal("Kontakt z klubem", "contact")] })]
      }),
      node("gallery", "Galeria działań", "Spotkania, RYE, nasadzenia i partnerstwa.", "Fotograficzna dokumentacja działań Rotary Club Silesia: od spotkań klubowych po współpracę międzynarodową.", { actions: [original("Galeria na stronie źródłowej", "galeria")] }),
      node("events", "Wydarzenia i spotkania", "Kalendarium, zaproszenia i plakaty RC Silesia.", "Spotkania klubowe, prelekcje gości, wydarzenia charytatywne i uroczystości. Archiwum zostało przeniesione z pierwotnej strony klubu.", { actions: [original("Kalendarium na stronie źródłowej", "spotkania"), internal("Kontakt w sprawie spotkania", "contact")] }),
      node("support", "Wsparcie", "Darowizny, składki, wydarzenia i partnerstwa.", "Możesz wspierać cele statutowe klubu, program ROTARY for PLANET, edukację i młodzież. Szczegóły wpłat oraz współpracy uzgodnij z RC Silesia.", { actions: [original("Moduł wsparcia RC Silesia", "wsparcie"), internal("Wolontariat i współpraca", "contact")] }),
      node("newsletter", "Newsletter i media", "Materiały tygodnia i oficjalny profil klubu.", "Archiwalny podgląd newslettera RC Silesia z okresu 20–27 maja 2026. To szkic redakcyjny, nie bieżący raport ani aktywna lista mailingowa.", { actions: [{ label: "Pobierz newsletter jako HTML", href: "./newsletter.html", download: true }, { label: "Oryginalny podgląd newslettera", href: `${sourceBase}newsletter-preview.html` }, { label: "Oficjalny Facebook RC Silesia", href: "https://www.facebook.com/p/Rotary-Club-Silesia-61569752879280/" }] })
    );
    const order = ["about", "rotary", "rotary-principles", "membership", "projects", "rotary-for-planet", "rye", "events", "gallery", "support", "newsletter", "documents-policies", "formal-data", "partners", "contact"];
    nodes.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }

  function eventStatus(date, today = new Date()) {
    const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(today);
    return date < localDate ? "ended" : date > localDate ? "upcoming" : "current";
  }
  const statusLabels = { ended: "Wydarzenie zakończone", upcoming: "Wydarzenie zapowiadane", current: "Wydarzenie aktualne" };
  const galleryLabels = { all: "Wszystkie", club: "Klub", rye: "RYE", planet: "PLANET", partners: "Partnerzy", international: "Twin Club", rotary: "Rotary" };

  function figure(image, e, poster = false) {
    return `<figure class="club-figure ${poster ? "is-poster" : ""}">
      <a href="${e(safe.localAsset(image.src))}" target="_blank" rel="noopener noreferrer" aria-label="${e(`Otwórz materiał: ${image.alt}`)}">
        <img src="${e(safe.localAsset(image.src))}" alt="${e(image.alt)}" width="${safe.dimension(image.width)}" height="${safe.dimension(image.height)}" loading="lazy" decoding="async" />
      </a><figcaption>${e(image.caption || image.alt)}</figcaption></figure>`;
  }

  function gallery(images, e) {
    return `<div class="club-gallery">${images.map((image) => figure(image, e)).join("")}</div>`;
  }

  function renderEvents(filter, e, type = "all") {
    const events = data.events.slice().sort((a, b) => b.date.localeCompare(a.date));
    const selected = events.filter((item) => (filter === "all" || eventStatus(item.date) === filter) && (type === "all" || item.type === type));
    const filters = { all: "Wszystkie", upcoming: "Zapowiadane", current: "Aktualne", ended: "Zakończone" };
    const types = { all: "Wszystkie rodzaje", meeting: "Spotkania", event: "Wydarzenia", milestone: "Kamienie milowe", proposal: "Brakujące spotkania" };
    if (type === "proposal") return `<div class="segmented-control" role="group" aria-label="Rodzaj wpisu">${Object.entries(types).map(([id, label]) => `<button type="button" data-action="events-type" data-event-type="${id}" aria-pressed="${type === id}">${label}</button>`).join("")}</div><section><h2>Uzupełnianie kalendarium</h2><p>Archiwum nie jest pełne. Brakujące wpisy wymagają weryfikacji daty, tematu, źródła i zgód na materiały.</p><a class="node-action-link" href="#contact" data-action="navigate" data-node-id="contact" data-contact-topic="meeting-topic">Zgłoś brakujące spotkanie</a></section>`;
    return `<div class="segmented-control" role="group" aria-label="Rodzaj wpisu">${Object.entries(types).map(([id, label]) => `<button type="button" data-action="events-type" data-event-type="${id}" aria-pressed="${type === id}">${label}</button>`).join("")}</div><div class="section-toolbar"><div class="segmented-control" role="group" aria-label="Status wydarzeń">${Object.entries(filters).map(([id, label]) => `<button type="button" data-action="events-filter" data-filter="${id}" aria-pressed="${filter === id}">${label}</button>`).join("")}</div><span class="result-count" role="status">Liczba wydarzeń: ${selected.length}</span></div>
      ${selected.length ? `<div class="event-grid">${selected.map((item) => `<article class="event-item">
        <div class="event-meta"><time datetime="${e(item.date)}">${e(new Intl.DateTimeFormat("pl-PL", { dateStyle: "long", timeZone: "Europe/Warsaw" }).format(new Date(`${item.date}T12:00:00Z`)))}${item.time ? ` · ${e(item.time)}` : ""}</time><span class="event-status" data-status="${eventStatus(item.date)}">${statusLabels[eventStatus(item.date)]}</span></div>
        <h2>${e(item.title)}</h2><p class="event-location">${e(item.location)}</p>
        ${item.image ? figure(item.image, e, true) : ""}
        ${item.speaker ? `<p><strong>${e(item.speakerLabel || "Gość")}: ${e(item.speaker)}</strong></p>` : ""}
        <details class="event-details"><summary>Opis wydarzenia</summary><p>${e(item.summary)}</p>${item.sourceUrl ? `<a href="${e(safe.href(item.sourceUrl))}">${e(item.sourceName)}</a>` : `<p class="material-note">Źródło: ${e(item.sourceName)}</p>`}</details>
      </article>`).join("")}</div>` : `<p class="empty-state" role="status">W przeniesionym kalendarium nie ma wydarzeń o tym statusie.</p>`}`;
  }

  function renderNewsletter(e) {
    const report = data.newsletter;
    return `<section class="newsletter-issue" aria-label="Szkic newslettera"><div class="section-toolbar"><h2>${e(report.period.label)}</h2><span class="editorial-badge">Szkic redakcyjny</span></div><p>${e(report.editorialNote)}</p>${report.sections.map((section) => `<section class="newsletter-section"><h3>${e(section.title)}</h3>${section.items.map((item) => `<div class="newsletter-entry"><h4>${e(item.title)}</h4><p>${e(item.text)}</p></div>`).join("")}</section>`).join("")}<p class="material-note">${e(report.footer)} Newsletter nie jest wysyłany automatycznie.</p></section>`;
  }

  function render(id, state, e) {
    if (id === "home") return `<section class="home-material"><h2>RC Silesia w działaniu</h2>${figure(data.gallery[0], e)}<div class="home-next"><h2>Z kalendarium</h2>${data.events.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map((item) => `<a href="#events" data-action="navigate" data-node-id="events"><time datetime="${e(item.date)}">${item.date.split("-").reverse().join(".")}</time><strong>${e(item.title)}</strong><span>${statusLabels[eventStatus(item.date)]}</span></a>`).join("")}</div></section>`;
    if (id === "rye") {
      const farewell = data.events.find((item) => item.date === "2026-06-16");
      return `<section class="raymundo-material"><h2>Pożegnanie Raymundo</h2><p>16 czerwca 2026 · Pole Golfowe w Mikołowie</p>${figure(farewell.image, e, true)}${figure(data.gallery[0], e)}</section>`;
    }
    if (id === "gallery") return `<p class="material-note">${publicationNote}</p><div class="section-toolbar"><div class="segmented-control" role="group" aria-label="Kategorie galerii">${Object.entries(galleryLabels).map(([key, label]) => `<button type="button" data-action="gallery-filter" data-category="${key}" aria-pressed="${state.galleryCategory === key}">${label}</button>`).join("")}</div></div>${gallery(data.gallery.filter((item) => state.galleryCategory === "all" || item.category === state.galleryCategory), e)}`;
    if (id === "events") return `<p class="material-note">Kalendarium nie stanowi pełnego archiwum klubu. Statusy wynikają z dat wydarzeń w strefie Europe/Warsaw; akceptacja redakcyjna materiałów pozostaje odrębną kwestią.</p>${renderEvents(state.eventFilter, e, state.eventType || "all")}`;
    if (id === "newsletter") return renderNewsletter(e);
    if (id === "support") return `<div class="support-options">
      <section><h2>Darowizna</h2><p>Wsparcie celów statutowych, programu ROTARY for PLANET, edukacji lub młodzieży.</p><a class="node-action-link" href="mailto:silesia@rotary.org.pl?subject=Darowizna%20na%20cele%20RC%20Silesia">Uzgodnij cel i dane do wpłaty</a></section>
      <section><h2>Składka członkowska</h2><p>Składka jest rozliczana oddzielnie od darowizn. Kwotę, okres i tytuł wpłaty potwierdza klub.</p><a class="node-action-link" href="mailto:silesia@rotary.org.pl?subject=Sk%C5%82adka%20cz%C5%82onkowska">Zapytaj o składkę</a></section>
      <section><h2>Wydarzenia i partnerstwo</h2><p>Udział w wydarzeniu, sponsoring, wsparcie rzeczowe lub współpraca instytucjonalna.</p><a class="node-action-link" href="mailto:silesia@rotary.org.pl?subject=Partnerstwo%20lub%20wydarzenie">Porozmawiaj o współpracy</a></section>
      </div><p class="material-note">Brak aktywnych płatności online. Moduł źródłowy jest makietą bez realizacji transakcji. Dane do przelewu należy potwierdzić z klubem.</p>`;
    if (id === "rotary-for-planet") return `<section class="club-film"><h2>Nasadzenie · 3 czerwca 2026</h2><video controls playsinline preload="metadata" aria-label="Film z działań RC Silesia przy nasadzeniu w ramach ROTARY for PLANET"><source src="${e(safe.localAsset(data.video))}" type="video/mp4" /></video></section>`;
    if (id === "international") return `<p class="material-note">${publicationNote}</p>${gallery(data.gallery.filter((image) => image.category === "international"), e)}`;
    if (id === "documents-policies") return `<div class="document-list">${data.documents.map((doc) => `<section><span class="editorial-badge">${e(doc.format)}</span><h2>${e(doc.title)}</h2><p>${e(doc.note)}</p><a class="node-action-link" href="${e(safe.href(doc.href))}" download>Pobierz ${e(doc.format)}</a></section>`).join("")}</div>`;
    return "";
  }

  function newsletterDocument(e) {
    return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-urASJ7aXaJ7NAySQo7XyZTQJdX+2tHG7jPUR/qNDEqM='; img-src data:; base-uri 'none'; form-action 'none'; object-src 'none'"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Newsletter RC Silesia | 20–27 maja 2026</title><style>
      *{box-sizing:border-box}body{margin:0;background:#f4f6f9;color:#26364d;font:16px/1.7 system-ui,sans-serif}main{max-width:820px;margin:auto;padding:28px}header{border-bottom:4px solid #f7a81b;padding-bottom:20px;margin-bottom:28px}img{width:200px;height:auto}h1,h2,h3,h4{color:#17458f;line-height:1.35}h1{font-size:28px}h2{font-size:24px}h3{font-size:20px}h4{font-size:17px}section{margin:24px 0}.newsletter-entry{padding:10px 0;border-bottom:1px solid #d9e1ec}.editorial-badge{padding:5px 9px;background:#fff0c9;color:#644500}.material-note{font-size:14px;color:#526174}a{color:#17458f}
      </style></head><body><main><header><img src="${e(data.logoDataUrl)}" width="480" height="248" alt="Rotary Klub Silesia, Dystrykt 2231"></header><h1>${e(data.newsletter.title)}</h1>${renderNewsletter(e)}<p><a href="${sourceBase}staging/layer-navigator/#media">Newsletter i media RC Silesia</a></p></main></body></html>`;
  }

  function renderLead(id, e) {
    const images = id === "rotary-for-planet" ? data.gallery.filter((image) => image.src.includes("group-linden") || image.category === "partners")
      : id === "rye" ? data.gallery.filter((image) => image.category === "rye") : [];
    return images.length ? `<section class="media-lead" aria-label="${id === "rye" ? "Wymiana młodzieży RYE" : "Działania ROTARY for PLANET"}">${gallery(images, e)}<p class="material-note">${publicationNote}</p></section>` : "";
  }

  window.RCS_CLUB = { extend, render, renderLead, eventStatus, newsletterDocument, resolveNodeId: (id) => aliases[id] || id || "home" };
})();
