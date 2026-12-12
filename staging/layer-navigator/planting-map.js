(function () {
  "use strict";
  const statuses = { planned: "Planowane", planted: "Posadzone", inspection: "Wymaga kontroli" };
  let libraryPromise = null;
  let activeMap = null;
  let generation = 0;

  function safeEvidenceHref(value) {
    if (typeof value !== "string") return "";
    if (/^assets\/docs\/[A-Za-z0-9._-]+\.(?:pdf|docx)$/i.test(value)) return value;
    try { const url = new URL(value); return url.protocol === "https:" ? url.href : ""; } catch { return ""; }
  }

  function publicRecords(data) {
    const records = [];
    const ids = new Set();
    for (const record of Array.isArray(data?.records) ? data.records : []) {
      if (!record || record.publicationStatus !== "approved" || !record.id || typeof record.id !== "string" || ids.has(record.id)) continue;
      if (!Object.hasOwn(statuses, record.status) || typeof record.label !== "string" || !record.label.trim()) continue;
      const location = record.location;
      if (!location || typeof location.lat !== "number" || typeof location.lng !== "number" || !Number.isFinite(location.lat) || !Number.isFinite(location.lng) || Math.abs(location.lat) > 85.05112878 || Math.abs(location.lng) > 180) continue;
      const evidenceHref = safeEvidenceHref(record.evidenceUrl);
      if (!evidenceHref) continue;
      ids.add(record.id);
      records.push({ id: record.id, label: record.label, status: record.status, location: { lat: location.lat, lng: location.lng }, evidenceHref });
    }
    return records;
  }

  function render(e) {
    const records = publicRecords(window.RCS_PLANTING_DATA);
    return `<section class="planting-map" aria-labelledby="planting-map-heading">
      <h2 id="planting-map-heading">Mapa nasadzeń</h2>
      <p class="material-note">Lokalizacje oznaczone w rejestrze źródłowym jako zatwierdzone do publikacji, z referencją do dokumentacji. Tabela demonstracyjna nie jest źródłem punktów na mapie.</p>
      <div class="segmented-control" role="group" aria-label="Status lokalizacji"><button type="button" data-map-filter="all" aria-pressed="true">Wszystkie lokalizacje</button>${Object.entries(statuses).map(([id, label]) => `<button type="button" data-map-filter="${id}" aria-pressed="false">${e(label)}</button>`).join("")}</div>
      <p data-map-record-status role="status">${records.length ? `Lokalizacje w rejestrze: ${records.length}.` : "Brak zatwierdzonych współrzędnych lokalizacji w rejestrze."}</p>
      <p data-map-privacy class="material-note">Podkład OpenStreetMap ładuje się dopiero po wybraniu poniższego przycisku. Dostawca mapy otrzyma wtedy standardowe dane żądania sieciowego. Strona nie pobiera lokalizacji Twojego urządzenia.</p>
      <div class="node-actions"><button class="node-action-link" type="button" data-load-map>Załaduj mapę OpenStreetMap</button><button class="node-action-link" type="button" data-hide-map hidden>Ukryj mapę</button></div>
      <div class="planting-map-canvas" data-map-canvas role="region" aria-label="Mapa lokalizacji nasadzeń" hidden></div>
      <p data-map-load-status role="status" aria-live="polite"></p>
      <ul class="map-record-list" data-map-record-list>${records.map((record) => `<li>${e(record.label)} · ${e(statuses[record.status])} · <a href="${e(record.evidenceHref)}">Dokumentacja ${e(record.id)}</a></li>`).join("")}</ul>
      <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Zgłoś błąd podkładu mapy</a>
    </section>`;
  }

  function loadLibrary() {
    if (libraryPromise) return libraryPromise;
    libraryPromise = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      const script = document.createElement('script');
      css.rel = 'stylesheet';
      css.href = './vendor/leaflet/leaflet.css';
      script.src = './vendor/leaflet/leaflet.js';
      let done = false;
      let cssReady = false;
      let jsReady = false;
      const timer = setTimeout(() => fail(), 10000);
      function fail() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        css.remove();
        script.remove();
        libraryPromise = null;
        reject(new Error('Nie udało się załadować lokalnej biblioteki mapy.'));
      }
      function ready() {
        if (done || !cssReady || !jsReady) return;
        if (window.L?.version !== '1.9.4') { fail(); return; }
        done = true;
        clearTimeout(timer);
        resolve(window.L);
      }
      css.onload = () => { cssReady = true; ready(); };
      script.onload = () => { jsReady = true; ready(); };
      css.onerror = fail;
      script.onerror = fail;
      document.head.append(css, script);
    });
    return libraryPromise;
  }

  function dispose() {
    generation += 1;
    if (activeMap) activeMap.remove();
    activeMap = null;
  }

  function popup(record) {
    const node = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = record.label;
    const status = document.createElement('p');
    status.textContent = statuses[record.status];
    const evidence = document.createElement('a');
    evidence.href = record.evidenceHref;
    evidence.textContent = `Dokumentacja ${record.id}`;
    node.append(title, status, evidence);
    return node;
  }

  function mount(scope) {
    const root = scope.querySelector('.planting-map');
    if (!root) return;
    const records = publicRecords(window.RCS_PLANTING_DATA);
    const canvas = root.querySelector('[data-map-canvas]');
    const button = root.querySelector('[data-load-map]');
    const hide = root.querySelector('[data-hide-map]');
    const status = root.querySelector('[data-map-load-status]');
    let filter = 'all';
    let markers = null;
    const revision = generation;
    function current() { return revision === generation && root.isConnected; }
    function selected() { return records.filter((record) => filter === 'all' || record.status === filter); }
    function refresh() {
      const shown = selected();
      root.querySelector('[data-map-record-status]').textContent = shown.length ? `Widoczne lokalizacje: ${shown.length}.` : 'Brak zatwierdzonych lokalizacji dla wybranego statusu.';
      const list = root.querySelector('[data-map-record-list]');
      list.replaceChildren();
      for (const record of shown) {
        const item = document.createElement('li');
        item.textContent = `${record.label} · ${statuses[record.status]} · `;
        const link = document.createElement('a');
        link.href = record.evidenceHref;
        link.textContent = `Dokumentacja ${record.id}`;
        item.appendChild(link);
        list.appendChild(item);
      }
      if (!activeMap || !markers) return;
      markers.clearLayers();
      for (const record of shown) window.L.marker([record.location.lat, record.location.lng], { title: record.label }).bindPopup(popup(record)).addTo(markers);
      if (shown.length) activeMap.fitBounds(shown.map((record) => [record.location.lat, record.location.lng]), { padding: [24, 24], maxZoom: 15, animate: false });
    }
    root.querySelectorAll('[data-map-filter]').forEach((tab) => tab.addEventListener('click', () => {
      filter = tab.dataset.mapFilter;
      root.querySelectorAll('[data-map-filter]').forEach((item) => item.setAttribute('aria-pressed', String(item === tab)));
      refresh();
    }));
    button.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = 'Ładowanie mapy…';
      try {
        const L = await loadLibrary();
        if (!current()) return;
        canvas.hidden = false;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        activeMap = L.map(canvas, { zoomControl: false, scrollWheelZoom: false, zoomAnimation: !reduced, fadeAnimation: !reduced, markerZoomAnimation: !reduced }).setView([52, 19], 6);
        L.control.zoom({ zoomInTitle: 'Powiększ mapę', zoomOutTitle: 'Pomniejsz mapę' }).addTo(activeMap);
        activeMap.attributionControl.setPosition('bottomleft');
        const layer = L.tileLayer(window.RCS_PLANTING_DATA.tileProvider.url, {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(activeMap);
        layer.on('tileerror', () => { if (current()) status.textContent = 'Nie udało się pobrać części podkładu mapy. Sprawdź połączenie z internetem.'; });
        markers = L.layerGroup().addTo(activeMap);
        refresh();
        status.textContent = records.length ? 'Mapa załadowana.' : 'Podkład mapy załadowany. Rejestr nie zawiera zatwierdzonych punktów nasadzeń.';
        button.hidden = true;
        hide.hidden = false;
      } catch (error) {
        if (!current()) return;
        if (activeMap) activeMap.remove();
        activeMap = null;
        canvas.hidden = true;
        status.textContent = error.message || 'Nie udało się załadować mapy.';
        button.textContent = 'Ponów ładowanie mapy';
      } finally {
        if (current()) button.disabled = false;
      }
    });
    hide.addEventListener('click', () => {
      if (activeMap) activeMap.remove();
      activeMap = null;
      markers = null;
      canvas.hidden = true;
      hide.hidden = true;
      button.hidden = false;
      button.textContent = 'Załaduj mapę OpenStreetMap';
      status.textContent = 'Mapa ukryta.';
      button.focus();
    });
  }

  window.RCS_MAP = { render, mount, dispose, publicRecords, safeEvidenceHref };
})();
