(function () {
  "use strict";
  const data = window.RCS_FEATURE_DATA;
  const safe = window.RCS_SECURITY;
  const materials = window.RCS_MATERIALS;
  const originalResolve = window.RCS_CLUB.resolveNodeId;
  const aliases = { "zasady-rotary": "rotary-principles", czlonkostwo: "membership", obszary: "projects", partnerstwa: "partners", aktualnosci: "news", dane: "formal-data", "polityki-standardy": "policies", "social-hub": "media", kierunki: "rotary-for-planet" };
  window.RCS_CLUB.resolveNodeId = (id) => aliases[id] || originalResolve(id);
  const makeNode = (id, label, summary) => ({ id, label, summary, body: summary, systemPriority: 0.7, accent: "#17458f", actions: [] });
  const channels = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", linkedin: "LinkedIn", x: "X", media: "Media" };
  const areas = [
    ["Propagowanie pokoju", "Dialog i wspólnota", "Spotkania międzypokoleniowe i integracja organizacji oraz mieszkańców wokół wspólnych projektów - budowanie porozumienia w społeczności lokalnej."],
    ["Walka z chorobami", "Zdrowe otoczenie", "Edukacja prozdrowotna i profilaktyczna oraz pokazywanie wpływu zieleni i aktywności na świeżym powietrzu na zdrowie mieszkańców."],
    ["Czysta woda i higiena", "Woda w krajobrazie", "Mała retencja, ogrody deszczowe i ochrona gleb przy nasadzeniach oraz edukacja wodna ograniczająca skutki suszy."],
    ["Pomoc matkom i dzieciom", "Rodzina z przyrodą", "Warsztaty i wydarzenia rodzinne oraz programy kontaktu dzieci i opiekunów z naturą w bezpiecznych przestrzeniach zieleni."],
    ["Wsparcie edukacji", "Zielona edukacja", "Lekcje terenowe, warsztaty o drzewach i bioróżnorodności oraz scenariusze i materiały dla szkół i przedszkoli."],
    ["Rozwój ekonomiczny", "Firmy dla Planety", "CSR, zielony wolontariat pracowniczy i sponsoring nasadzeń oraz odpowiedzialne partnerstwa lokalnego biznesu."],
    ["Ochrona środowiska", "ROTARY for PLANET", "Sadzenie drzew, ochrona bioróżnorodności i edukacja ekologiczna ze Śląskim Ogrodem Botanicznym - właściwe miejsce, właściwy gatunek, pielęgnacja i monitoring."]
  ];

  function extend(nodes) {
    const find = (id, list = nodes) => {
      for (const item of list) {
        if (item.id === id) return item;
        const found = find(id, item.children || []);
        if (found) return found;
      }
    };
    nodes.push(makeNode("news", "Aktualności", "Komunikaty i materiały redakcyjne RC Silesia."));
    nodes.push(makeNode("media", "Media i kanały społecznościowe", "Oficjalne kanały, materiały medialne i newsletter."));
    nodes.push(makeNode("policies", "Polityki i standardy", "Publiczna lista dokumentów, statusów i prac przygotowawczych."));
    const documents = find("documents-policies");
    documents.children.push(makeNode("privacy", "Prywatność strony", "Prywatność lokalnego Navigatora i korespondencji z klubem."));
    documents.actions.push({ label: "Polityki i standardy", nodeId: "policies" });
    const planet = find("rotary-for-planet");
    planet.children.push(makeNode("planting-standard", "Standard i proces nasadzenia", "Zgoda właściciela, ocena siedliska, pielęgnacja i monitoring."));
    planet.children.push(makeNode("planting-registry", "Rejestr i mapa nasadzeń", "Dane demonstracyjne i mapa lokalizacji zatwierdzonych do publikacji."));
    planet.actions = planet.actions.filter((action) => !action.href?.endsWith("#planet"));
    const privacy = find("privacy-policy");
    privacy.actions.push({ label: "Prywatność lokalnego Navigatora", nodeId: "privacy" });
    find("newsletter").actions.push({ label: "Kanały i media RC Silesia", nodeId: "media" });
    const visit = (list) => {
      for (const item of list) {
        item.actions = (item.actions || []).map((action) => {
          const href = action.href && sourceHref(action.href);
          return href?.startsWith('#') ? { ...action, href: undefined, nodeId: href.slice(1) } : action;
        }).filter((action) => action.nodeId !== item.id);
        visit(item.children || []);
      }
    };
    visit(nodes);
  }

  function navigate(label, node, e, topic) {
    return `<a class="node-action-link" href="#${node}" data-action="navigate" data-node-id="${node}" ${topic ? `data-contact-topic="${topic}"` : ""}>${e(label)}</a>`;
  }
  function sourceHref(href) {
    const cleaned = safe.href(href);
    if (!cleaned) return "";
    const url = new URL(cleaned, "https://rc-silesia.github.io/WEBSITE/staging/index.html");
    if (url.origin === "https://rc-silesia.github.io" && url.pathname.startsWith('/WEBSITE/')) {
      if (['/WEBSITE/', '/WEBSITE/index.html', '/WEBSITE/staging/', '/WEBSITE/staging/index.html'].includes(url.pathname)) return `#${window.RCS_CLUB.resolveNodeId(url.hash.slice(1))}`;
      const pages = { 'mlodziez-wymiana.html': 'rye', 'mlodziez-rotaract.html': 'rotaract', 'newsletter-preview.html': 'newsletter' };
      const page = url.pathname.slice('/WEBSITE/'.length);
      if (pages[page]) return `#${pages[page]}`;
      if (url.pathname.includes("/assets/docs/")) return materials.documents.find((item) => url.pathname.endsWith(item.href.split("/").pop()))?.href || url.href;
    }
    return safe.https(url.href);
  }
  function blocks(card, e) {
    const title = card.title || card.blocks[0]?.text || "Podstawa działania";
    return `<details class="feature-disclosure"><summary>${e(title)}</summary>${card.blocks.filter((block) => block.text !== title).map((block) => block.items ? `<${["ul", "ol"].includes(block.tag) ? block.tag : "ul"}>${block.items.map((item) => `<li>${e(item)}</li>`).join("")}</${["ul", "ol"].includes(block.tag) ? block.tag : "ul"}>` : `<${["p", "h4", "h5"].includes(block.tag) ? block.tag : "p"}>${e(block.text)}</${["p", "h4", "h5"].includes(block.tag) ? block.tag : "p"}>`).join("")}${card.links.map((link) => {
      const href = sourceHref(link.href);
      return href ? `<a class="node-action-link" href="${e(href)}" ${href.startsWith("#") ? `data-action="navigate" data-node-id="${e(href.slice(1))}"` : ""}>${e(link.label)}</a>` : "";
    }).join("")}</details>`;
  }

  function bodies(e) {
    return `<section class="organization-bodies"><h2>Organy statutowe i osoby funkcyjne</h2><p class="material-note">Skład podano według źródłowego stagingu. Aktualność osób, kadencji i obsady funkcji wymaga potwierdzenia przez klub. Braki nie zostały uzupełnione domysłami.</p><p>${e(data.site.statutoryBodies.termNote)}</p>${data.site.statutoryBodies.bodies.map((body) => `<details class="feature-disclosure"><summary>${e(body.name)}</summary><p>${e(body.shortDescription)}</p><p class="material-note">${e(body.statutoryReference)}</p>${body.composition ? `<p>${e(body.composition)}</p>` : ""}<h3>Zadania statutowe</h3><ul>${body.statutoryTasks.map((task) => `<li>${e(task)}</li>`).join("")}</ul>${body.additionalInfo ? `<h3>Terminy i zasady</h3><ul>${body.additionalInfo.map((item) => `<li>${e(item)}</li>`).join("")}</ul>` : ""}${body.representationRule ? `<h3>Reprezentacja</h3><p>${e(body.representationRule)}</p>` : ""}${body.members ? `<h3>Skład w źródłowym stagingu</h3><ul>${body.members.map((person) => `<li>${e(person.name || "Do uzupełnienia")} · ${e(person.role || "Funkcja do potwierdzenia")}</li>`).join("")}</ul>` : `<p class="material-note">Liczba członków: do potwierdzenia przez klub.</p>`}${body.membersNote ? `<p class="material-note">${e(body.membersNote)}</p>` : ""}</details>`).join("")}</section>`;
  }

  function policies(e) {
    return `<section class="policy-register"><p class="material-note">Lista planowanych dokumentów nie jest dowodem ich przyjęcia. Pierwotne UI zawiera również deklaracje z niewypełnionymi numerami uchwał; bez dokumentu źródłowego nie oznaczamy ich jako potwierdzonych. Prywatne rejestry dostępu i materiały operacyjne ngOs nie są publikowane.</p><label for="policy-search">Szukaj dokumentu<input type="search" id="policy-search" placeholder="Nazwa dokumentu lub kategorii"></label>${data.policies.map((category) => `<details class="feature-disclosure" data-policy-category><summary>${e(category.title)}</summary><ul class="policy-records">${category.items.map((item) => `<li data-policy-item><strong>${e(item.title)}</strong><p>${/przyjęta|wdrożone|prowadzony/.test(item.sourceStatus) ? "Status formalny niepotwierdzony dokumentem w tym pakiecie." : e(item.sourceStatus)}</p>${/przyjęta|wdrożone|prowadzony/.test(item.sourceStatus) ? `<p class="material-note">Wpis źródłowy, niezweryfikowany: ${e(item.sourceStatus)}</p>` : ""}</li>`).join("")}</ul></details>`).join("")}<p data-policy-empty hidden role="status">Brak dokumentów pasujących do wyszukiwania.</p>${navigate("Dokumenty do pobrania", "documents-policies", e)} ${navigate("Prywatność strony", "privacy", e)}</section>`;
  }

  function registry(e) {
    return `<section class="planting-registry"><h2>Rejestr nasadzeń · dane demonstracyjne</h2><p>To nie jest rejestr potwierdzonych nasadzeń. Poniższe wiersze pokazują planowany zakres danych i nie są podstawą do liczenia efektów programu.</p><div class="table-scroll" tabindex="0" role="region" aria-label="Demonstracyjny rejestr nasadzeń"><table><caption>Przykładowe etapy przygotowania nasadzenia</caption><thead><tr>${["Status", "Lokalizacja", "Gatunki", "Liczba", "Opiekun", "Kontrola"].map((label) => `<th scope="col">${label}</th>`).join("")}</tr></thead><tbody>${data.site.plantingsDemo.map((row) => `<tr>${[row.status, row.location, row.species, row.count, row.caretaker, row.inspection].map((cell) => `<td>${e(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><details class="feature-disclosure"><summary>Komunikacja efektów i monitoring</summary><ul><li>Gatunek, lokalizacja, opiekun i dokumentacja dla każdego nasadzenia.</li><li>Monitoring przeżywalności po 12 i 24 miesiącach.</li><li>Brak przeliczania darowizn na liczbę drzew bez potwierdzonych kosztów.</li><li>Brak sum i deklaracji pochłaniania CO₂ na podstawie danych demonstracyjnych.</li></ul></details><div class="node-actions">${navigate("Zgłoś lokalizację", "contact", e, "planet-location")}<a class="node-action-link" href="${e(safe.href(materials.documents.find((doc) => doc.format === "PDF").href))}" download>Porozumienie ramowe PDF</a></div></section>`;
  }

  function standard(e) {
    const steps = [
      ["Zgoda właściciela terenu", "Nasadzenie wymaga jasnej zgody właściciela albo zarządcy miejsca."],
      ["Ocena siedliska", "Warunki glebowe, wodne, przestrzenne i użytkowe lokalizacji."],
      ["Dobór gatunku", "Dobór do siedliska, funkcji miejsca i możliwości pielęgnacji, ze wsparciem merytorycznym ŚOB."],
      ["Opiekun pielęgnacji", "Wskazanie opiekuna podlewania i kontroli."],
      ["Rejestr nasadzeń", "Lokalizacje, gatunki, liczba roślin, opiekunowie i statusy."],
      ["Monitoring przeżywalności", "Kontrole po 12 i 24 miesiącach oraz dokumentowanie rzeczywistych efektów."]
    ];
    return `<section><h2>Standard odpowiedzialnego nasadzenia</h2><p>Liczy się właściwy dobór miejsca i gatunku, pielęgnacja, dokumentacja oraz monitoring, nie sama liczba posadzonych drzew.</p>${steps.map(([title, body]) => `<details class="feature-disclosure"><summary>${title}</summary><p>${body}</p></details>`).join("")}<h2>Proces</h2><ol class="process-list"><li>Zgłoszenie lokalizacji i statusu własności.</li><li>Ocena merytoryczna siedliska i ryzyk.</li><li>Sadzenie z partnerami i edukacja środowiskowa.</li><li>Monitoring po 12 i 24 miesiącach, pielęgnacja oraz ewentualne dosadzenia.</li></ol><div class="node-actions">${navigate("Zgłoś nasadzenie", "contact", e, "planet-location")}${navigate("Dołącz jako wolontariusz", "contact", e, "planet-volunteer")}${navigate("Zostań sponsorem", "contact", e, "partnership")}${navigate("Rejestr nasadzeń", "planting-registry", e)}</div></section>`;
  }

  function media(e) {
    return `<section class="media-module"><div class="feature-tabs" role="tablist" aria-label="Kanały RC Silesia">${Object.entries(channels).map(([id, label], index) => `<button role="tab" type="button" data-media-tab="${id}" id="media-tab-${id}" aria-controls="media-panel-${id}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${label}</button>`).join("")}</div><p class="material-note">Tylko oficjalne kanały. Bez automatycznego pobierania hashtagów, komentarzy i wzmianek; żaden widget nie jest ładowany przy otwieraniu tej sekcji.</p>${Object.entries(channels).map(([id, label], index) => `<section role="tabpanel" id="media-panel-${id}" aria-labelledby="media-tab-${id}" ${index === 0 ? "" : "hidden"}><h2>${label}</h2>${id === "media" ? `${navigate("Newsletter tygodniowy", "newsletter", e)}${navigate("Zgłoś materiał medialny", "contact", e, "media")}<p>Materiały wideo, wywiady i informacje prasowe: lista redakcyjna w przygotowaniu.</p>` : `${id === "facebook" ? `<a class="node-action-link" href="https://www.facebook.com/p/Rotary-Club-Silesia-61569752879280/">Otwórz oficjalny Facebook</a>` : `<p class="material-note">Oficjalny adres kanału ${label} nie został skonfigurowany w materiale źródłowym.</p>`}<button type="button" class="plain-button" data-media-load="${id}">Sprawdź podłączenie ${label}</button><p data-media-status="${id}" role="status"></p>`}</section>`).join("")}</section>`;
  }

  function render(id, e, existing) {
    if (id === "projects") return `<section class="areas-module"><h2>Obszary działania i lokalna realizacja</h2><p class="material-note">Kierunki działań opisane w pierwotnym UI; nie stanowią rejestru zakończonych projektów.</p><div class="feature-tabs" role="tablist" aria-label="Obszary służby Rotary">${areas.map(([label], index) => `<button role="tab" type="button" id="area-tab-${index}" aria-controls="area-panel-${index}" aria-selected="${index === 6}" tabindex="${index === 6 ? 0 : -1}" data-area-tab="${index}">${e(label)}</button>`).join("")}</div>${areas.map(([label, title, text], index) => `<section role="tabpanel" id="area-panel-${index}" aria-labelledby="area-tab-${index}" ${index === 6 ? "" : "hidden"}><p class="material-note">Lokalna realizacja · ${e(label)}</p><h3>${e(title)}</h3><p>${e(text)}</p>${navigate("Porozmawiaj o projekcie", "contact", e, index === 6 ? "planet-location" : "partnership")}</section>`).join("")}</section>`;
    if (id === "formal-board") return bodies(e);
    if (id === "policies") return policies(e);
    if (id === "planting-registry") return `${window.RCS_MAP.render(e)}${registry(e)}`;
    if (id === "planting-standard") return standard(e);
    if (id === "media") return media(e);
    if (id === "membership") return `<section aria-label="Statutowe typy członkostwa">${data.cards.czlonkostwo.map((card) => blocks(card, e)).join("")}${navigate("Zapytaj o członkostwo czynne", "contact", e, "active-member")}${navigate("Zostań członkiem wspierającym", "contact", e, "supporting-member")}</section>`;
    if (id === "rotary-principles") return `<section aria-label="Zasady i obszary służby Rotary">${data.cards["zasady-rotary"].map((card) => blocks(card, e)).join("")}</section>`;
    if (id === "partners") return `<section aria-label="Partnerstwa RC Silesia">${data.cards.partnerstwa.map((card) => blocks(card, e)).join("")}${navigate("Zaproponuj partnerstwo", "contact", e, "partnership")}${existing}</section>`;
    if (id === "news") return `<section class="news-list">${data.cards.aktualnosci.map((card) => blocks(card, e)).join("")}<p class="material-note">Przeniesione szkice źródłowego stagingu. Nie oznaczają zatwierdzenia nowych komunikatów.</p>${navigate("Wydarzenia i spotkania", "events", e)}${navigate("Zaproponuj temat", "contact", e, "meeting-topic")}</section>`;
    if (id === "privacy") return `<section><h2>Lokalny Navigator</h2><p>Dane adaptacji układu są przechowywane wyłącznie w tej przeglądarce. Ustawienia i reset są dostępne w Panelu. Analityka UX i dane demograficzne są domyślnie wyłączone.</p><p>Formularze kontaktu i wpłat są makietami bez wysyłki i płatności online. Pola formularzy nie są zapisywane w localStorage ani na serwerze. Wpisy pozostają w pamięci bieżącej karty do przeładowania.</p><p>Pozycje przewinięcia stron są zapisywane w sessionStorage na czas sesji karty. Potwierdzenie przeczytania informacji o prywatności zapisuje się lokalnie, niezależnie od ustawień analityki.</p><h2>Korespondencja z klubem</h2><p>Administratorem korespondencji jest Rotary Klub Silesia. Kontakt: silesia@rotary.org.pl. Szczegółowe zasady obsługi e-mail, praw osób i okresów przetwarzania opisuje polityka klubu.</p><a class="node-action-link" href="https://rc-silesia.github.io/WEBSITE/privacy.html">Polityka prywatności klubu</a><h2>Treści zewnętrzne</h2><p>Odnośniki do zewnętrznych stron otwierają się po kliknięciu i podlegają zasadom ich dostawców. Nie są aktywowane zewnętrzne widgety społecznościowe, formularze ani bramki płatnicze.</p><p>Lokalny podkład Natural Earth przedstawia uproszczony zarys Polski. Mapa nie pobiera kafelków zewnętrznych, nie przekazuje adresu IP dostawcy map i nie pobiera lokalizacji urządzenia.</p>${navigate("Polityki i standardy", "policies", e)}</section>`;
    if (id === "rotary-for-planet") return `<div class="node-actions">${navigate("Standard i proces", "planting-standard", e)}${navigate("Rejestr i mapa nasadzeń", "planting-registry", e)}${navigate("Zgłoś lokalizację", "contact", e, "planet-location")}${navigate("Wolontariat", "contact", e, "planet-volunteer")}${navigate("Sponsoring", "contact", e, "partnership")}<a class="node-action-link" href="#support" data-action="navigate" data-node-id="support" data-support-kind="donation" data-support-purpose="planet">Wesprzyj nasadzenia</a></div><details class="feature-disclosure"><summary>Materiały źródłowe Rotary Polska</summary><p>Materiały o pierwotnych założeniach programu nie zastępują lokalnej dokumentacji RC Silesia / ŚOB ZS.</p><a class="node-action-link" href="${e(safe.href(data.site.rotaryForPlanet.links.officialPage.url))}">Strona programu Rotary Polska</a><a class="node-action-link" href="${e(safe.href(data.site.rotaryForPlanet.links.presentation.url))}">Prezentacja programu PDF</a><p class="material-note">Oryginalny odnośnik do filmu programu wymaga aktualizacji; lokalny film z nasadzenia pozostaje dostępny poniżej.</p></details>${existing}`;
    return existing;
  }

  function mount(scope) {
    const areaTabs = Array.from(scope.querySelectorAll('[data-area-tab]'));
    const activateArea = (tab, focus) => {
      areaTabs.forEach((item) => { item.setAttribute('aria-selected', String(item === tab)); item.tabIndex = item === tab ? 0 : -1; });
      scope.querySelectorAll('.areas-module [role="tabpanel"]').forEach((panel) => { panel.hidden = panel.id !== tab.getAttribute('aria-controls'); });
      if (focus) tab.focus();
    };
    areaTabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateArea(tab, false));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? areaTabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + areaTabs.length) % areaTabs.length;
        activateArea(areaTabs[next], true);
      });
    });
    const search = scope.querySelector('#policy-search');
    search?.addEventListener('input', () => {
      const query = search.value.toLocaleLowerCase('pl-PL').trim();
      let any = false;
      scope.querySelectorAll('[data-policy-category]').forEach((category) => {
        let visible = false;
        category.querySelectorAll('[data-policy-item]').forEach((item) => {
          item.hidden = !`${category.querySelector('summary').textContent} ${item.textContent}`.toLocaleLowerCase('pl-PL').includes(query);
          if (!item.hidden) visible = true;
        });
        category.hidden = !visible;
        if (query && visible) category.open = true;
        if (visible) any = true;
      });
      scope.querySelector('[data-policy-empty]').hidden = any;
    });
    const tabs = Array.from(scope.querySelectorAll('[data-media-tab]'));
    const activate = (tab, focus) => {
      for (const item of tabs) { const active = item === tab; item.setAttribute('aria-selected', String(active)); item.tabIndex = active ? 0 : -1; }
      scope.querySelectorAll('[role="tabpanel"]').forEach((panel) => { panel.hidden = panel.id !== tab.getAttribute('aria-controls'); });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab, false));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        activate(tabs[next], true);
      });
    });
    scope.querySelectorAll('[data-media-load]').forEach((button) => button.addEventListener('click', () => {
      const channel = button.dataset.mediaLoad;
      scope.querySelector(`[data-media-status="${channel}"]`).textContent = channel === 'facebook' ? 'Oficjalny profil jest podłączony odnośnikiem. Widget Facebook pozostaje nieaktywny, zgodnie ze stanem pierwotnego UI.' : `${channels[channel]} nie ma skonfigurowanego oficjalnego adresu lub widgetu. Nic nie zostało załadowane z zewnątrz.`;
      button.disabled = true;
    }));
  }

  window.RCS_ORGANIZATION = { extend, render, mount, sourceHref };
})();
