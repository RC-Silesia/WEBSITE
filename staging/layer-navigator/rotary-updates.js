(function () {
  "use strict";
  const data = window.RCS_ROTARY_UPDATES_DATA;
  const hosts = new Set(["rotary.org.pl", "www.rotary.org", "my.rotary.org"]);
  const normalize = (value) => String(value).toLocaleLowerCase("pl-PL").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
  function publicHref(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && hosts.has(url.hostname) && !url.username && !url.password && !url.port && !url.search && !url.hash ? url.href : "";
    } catch { return ""; }
  }
  function selectEntries(query = "", topic = "all") {
    const tokens = normalize(query).trim().split(/\s+/).filter(Boolean);
    return data.entries.filter((entry) => (topic === "all" || entry.categories.includes(topic)) &&
      tokens.every((token) => normalize([entry.title, entry.note || "", ...entry.categories.map((id) => data.topics.find((item) => item.id === id)?.label || "")].join(" ")).includes(token)))
      .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt) || a.id.localeCompare(b.id));
  }
  function extend(nodes) {
    const visit = (list) => list.forEach((node) => {
      if (["rotary", "news", "media", "newsletter"].includes(node.id)) node.actions.push({ label: "Komunikaty Rotary", nodeId: "rotary-updates" });
      visit(node.children || []);
    });
    visit(nodes);
    nodes.push({ id: "rotary-updates", label: "Komunikaty Rotary", summary: "Dystrykt 2231, Foundation, Polio, pokój, młodzież i zaproszenia.",
      body: "Publiczne aktualności Rotary International i materiały przekazywane przez Mariana Januszkiewicza.", accent: "#17458f", systemPriority: 0.7,
      actions: [{ label: "Rotary", nodeId: "rotary" }, { label: "Wydarzenia klubu", nodeId: "events" }] });
    const resolve = window.RCS_CLUB.resolveNodeId;
    window.RCS_CLUB.resolveNodeId = (id) => id === "komunikaty-rotary" ? "rotary-updates" : resolve(id);
  }
  function cards(entries, e) {
    return entries.map((entry) => {
      const resources = entry.primaryResource
        ? [{ label: "Archiwum Rotary Polska", url: entry.primaryResource }]
        : entry.categories.map((id) => data.topics.find((topic) => topic.id === id)).filter(Boolean);
      return '<article class="rotary-update"><p class="material-note">Przekazano: <time datetime="' + e(entry.receivedAt) + '">' + e(entry.receivedAt) +
        '</time></p><h2>' + e(entry.title) + '</h2>' + (entry.note ? '<p>' + e(entry.note) + '</p>' : '') +
        '<p class="update-topics">' + entry.categories.map((id) => e(data.topics.find((topic) => topic.id === id)?.label || id)).join(' · ') +
        '</p><div class="node-actions">' + resources.map((resource) => {
          const href = publicHref(resource.url);
          return href ? '<a href="' + e(href) + '" target="_blank" rel="noopener noreferrer">' + e(resource.label) + '</a>' : '';
        }).join('') + '</div></article>';
    }).join("");
  }
  function renderForwarded(e) {
    return '<p>Materiały przekazywane przez Mariana Januszkiewicza. Autorami materiałów źródłowych są Rotary International, The Rotary Foundation, Dystrykt 2231 i organizatorzy inicjatyw.</p>' +
      '<p class="material-note">Daty oznaczają przekazanie informacji, nie daty wydarzeń. Odsyłacze prowadzą do publicznych zasobów tematycznych, nie do prywatnej korespondencji. Propozycje projektów nie oznaczają ich przyjęcia ani finansowania przez RC Silesia. Stan katalogu: ' + e(data.checkedAt) + '.</p>' +
      '<div class="updates-filters"><label for="updates-search">Szukaj komunikatu<input id="updates-search" type="search"></label>' +
      '<label for="updates-topic">Temat<select id="updates-topic"><option value="all">Wszystkie tematy</option>' +
      data.topics.map((topic) => '<option value="' + e(topic.id) + '">' + e(topic.label) + '</option>').join("") +
      '</select></label><button type="button" class="plain-button" data-updates-clear>Wyczyść</button></div>' +
      '<p data-updates-count role="status">Wyświetlono 12 z ' + data.entries.length + ' komunikatów.</p>' +
      '<div data-updates-list>' + cards(selectEntries().slice(0, 12), e) + '</div>' +
      '<button type="button" class="node-action-link" data-updates-more>Pokaż kolejne</button>';
  }
  function newsStatus(now = Date.now()) {
    const news = window.RCS_RI_NEWS_DATA;
    if (!news?.entries?.length) return { kind: "empty", message: "Nie ma jeszcze poprawnie pobranych aktualności Rotary International." };
    if (news.status === "error") return { kind: "error", message: "Ostatnia próba aktualizacji nie powiodła się. Zachowano ostatnie poprawnie pobrane nagłówki." };
    if (!Number.isFinite(Date.parse(news.fetchedAt)) || now - Date.parse(news.fetchedAt) > 48 * 3600000) {
      return { kind: "stale", message: "Od ostatniego sprawdzenia źródła minęło ponad 48 godzin. Nagłówki mogą być nieaktualne." };
    }
    return { kind: "ok", message: "Nagłówki pobrano z oficjalnego kanału Rotary International." };
  }
  function newsDate(value, withTime = false) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "Brak potwierdzonej daty";
    return new Intl.DateTimeFormat("pl-PL", { dateStyle: "long", ...(withTime ? { timeStyle: "short" } : {}), timeZone: "Europe/Warsaw" }).format(date);
  }
  function renderNews(e) {
    const news = window.RCS_RI_NEWS_DATA;
    const status = newsStatus();
    return '<section aria-labelledby="ri-news-heading"><h2 id="ri-news-heading">Rotary International</h2>' +
      '<p class="material-note">Źródło: <a href="https://www.rotary.org/rss.xml" target="_blank" rel="noopener noreferrer">oficjalny kanał RSS</a>. Nagłówki w języku oryginału.</p>' +
      (news?.fetchedAt ? '<p class="material-note">Ostatnie poprawne pobranie: <time datetime="' + e(news.fetchedAt) + '">' + e(newsDate(news.fetchedAt, true)) + '</time>.</p>' : '') +
      '<p class="ri-news-status" data-ri-status="' + status.kind + '" role="status">' + e(status.message) + '</p>' +
      '<div class="ri-news-list">' + (news?.entries || []).map((entry) => {
        const href = publicHref(entry.url);
        const title = e(entry.title);
        return '<article class="ri-news-item"><p class="material-note">Opublikowano: <time datetime="' + e(entry.publishedAt) + '">' + e(newsDate(entry.publishedAt)) +
          '</time></p><h3 lang="en">' + (href ? '<a href="' + e(href) + '" target="_blank" rel="noopener noreferrer">' + title + '</a>' : title) + '</h3></article>';
      }).join("") + '</div></section>';
  }
  function render(id, e, existing = "") {
    if (id !== "rotary-updates") return existing;
    return '<section class="rotary-updates"><div class="feature-tabs" role="tablist" aria-label="Źródło komunikatów">' +
      '<button type="button" role="tab" id="updates-tab-ri" aria-controls="updates-panel-ri" aria-selected="true" tabindex="0" data-updates-source="ri">Rotary International</button>' +
      '<button type="button" role="tab" id="updates-tab-forwarded" aria-controls="updates-panel-forwarded" aria-selected="false" tabindex="-1" data-updates-source="forwarded">Od Mariana</button></div>' +
      '<section role="tabpanel" id="updates-panel-ri" aria-labelledby="updates-tab-ri">' + renderNews(e) + '</section>' +
      '<section role="tabpanel" id="updates-panel-forwarded" aria-labelledby="updates-tab-forwarded" hidden>' + renderForwarded(e) + '</section></section>';
  }
  function mount(scope, e) {
    const root = scope.querySelector(".rotary-updates");
    if (!root) return;
    const tabs = Array.from(root.querySelectorAll("[data-updates-source]"));
    function activate(tab, focus) {
      for (const item of tabs) { item.setAttribute("aria-selected", String(item === tab)); item.tabIndex = item === tab ? 0 : -1; }
      for (const panel of root.querySelectorAll(':scope > [role="tabpanel"]')) panel.hidden = panel.id !== tab.getAttribute("aria-controls");
      if (focus) tab.focus();
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(tab, false));
      tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        activate(tabs[next], true);
      });
    });
    const search = root.querySelector("#updates-search");
    const topic = root.querySelector("#updates-topic");
    const more = root.querySelector("[data-updates-more]");
    let limit = 12;
    function refresh(reset) {
      if (reset) limit = 12;
      const entries = selectEntries(search.value, topic.value);
      root.querySelector("[data-updates-list]").innerHTML = cards(entries.slice(0, limit), e);
      root.querySelector("[data-updates-count]").textContent = entries.length ? "Wyświetlono " + Math.min(limit, entries.length) + " z " + entries.length + " komunikatów." : "Brak pasujących komunikatów.";
      more.hidden = limit >= entries.length;
    }
    search.addEventListener("input", () => refresh(true));
    topic.addEventListener("change", () => refresh(true));
    more.addEventListener("click", () => { limit += 12; refresh(false); });
    root.querySelector("[data-updates-clear]").addEventListener("click", () => { search.value = ""; topic.value = "all"; refresh(true); search.focus(); });
  }
  window.RCS_UPDATES = { extend, render, mount, selectEntries, publicHref, newsStatus };
})();
