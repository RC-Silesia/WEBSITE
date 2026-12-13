(function () {
  "use strict";
  const source = window.RCS_FEATURE_DATA;
  const safe = window.RCS_SECURITY;
  const materials = window.RCS_MATERIALS;
  const topicIds = new Set(source.contactTopics.map((topic) => topic.value));
  const draft = { contact: {}, support: {} };
  let contactTopic = "meeting";
  let supportKind = "donation";
  let donationAmount = "100";
  let carouselIndex = 0;
  let carouselTimer = null;
  let carouselPlaying = false;
  let carouselCleanup = null;
  const supportTabs = { donation: "Darowizna", membership: "Składka członkowska", event: "Wydarzenie / partnerstwo" };

  function extend(nodes) {
    const visit = (list) => {
      for (const item of list) {
        if (item.id === "contact") {
          item.summary = "Spotkania, członkostwo, partnerstwa, media i ROTARY for PLANET.";
          item.body = "Wybierz temat kontaktu z RC Silesia. Formularz jest lokalną makietą bez wysyłki; bezpośredni kontakt pozostaje dostępny e-mailem.";
          item.actions = item.actions.filter((action) => !action.href?.startsWith("mailto:"));
        }
        if (item.id === "contact-meeting") {
          item.summary = "Terminy i udział w spotkaniach RC Silesia.";
          item.body = "Kontakt z klubem w sprawie najbliższego spotkania.";
          item.actions = [{ label: "Pełny kontakt z klubem", nodeId: "contact" }];
        }
        if (item.id === "support") item.body = "Darowizna, składka i wpłata na wydarzenie mają różny charakter księgowy. Moduł przygotowuje instrukcję i tytuł wpłaty, ale nie realizuje transakcji online.";
        if (item.id === "formal-data") item.actions = [
          { label: "Dokumenty klubu", nodeId: "documents-policies" },
          { label: "Wpłaty i wsparcie", nodeId: "support" }
        ];
        visit(item.children || []);
      }
    };
    visit(nodes);
  }

  function route(target) {
    if (topicIds.has(target.dataset.contactTopic)) contactTopic = target.dataset.contactTopic;
    if (target.dataset.supportKind in supportTabs) supportKind = target.dataset.supportKind;
    if (target.dataset.supportPurpose === 'planet') draft.support['donation-purpose'] = 'ROTARY for PLANET';
  }

  function stopCarousel() {
    if (carouselTimer !== null) clearTimeout(carouselTimer);
    carouselTimer = null;
    carouselPlaying = false;
    const play = document.querySelector?.('[data-carousel-play]');
    if (play) { play.textContent = 'Uruchom pokaz'; play.setAttribute('aria-pressed', 'false'); }
  }

  function beforeRender(scope) {
    stopCarousel();
    carouselCleanup?.();
    carouselCleanup = null;
    scope.querySelectorAll("form[data-local-form]").forEach((form) => {
      const store = form.dataset.localForm === "contact" ? draft.contact : draft.support;
      for (const field of form.elements) {
        if (!field.name) continue;
        store[field.name] = field.type === "checkbox" ? field.checked : field.value;
      }
    });
  }

  function contactField(field, id, e, store) {
    const value = store[field.name] ?? "";
    const label = e(field.name);
    if (field.type === "checkbox") return `<label class="check-field" for="${id}"><input type="checkbox" id="${id}" name="${e(field.name)}" value="tak" ${value ? "checked" : ""}>${label}</label>`;
    if (field.type === "textarea") return `<label for="${id}">${label}<textarea id="${id}" name="${e(field.name)}" rows="3">${e(value)}</textarea></label>`;
    if (field.type === "select") return `<label for="${id}">${label}<select id="${id}" name="${e(field.name)}"><option value="">Wybierz</option>${field.options.map((option) => `<option value="${e(option.value)}" ${value === option.value ? "selected" : ""}>${e(option.label)}</option>`).join("")}</select></label>`;
    return `<label for="${id}">${label}<input type="${field.type === "email" ? "email" : "text"}" id="${id}" name="${e(field.name)}" value="${e(value)}"></label>`;
  }

  function renderMailContact(e, subject = "") {
    const address = "silesia@rotary.org.pl";
    const gmail = new URL("https://mail.google.com/mail/");
    gmail.searchParams.set("view", "cm");
    gmail.searchParams.set("fs", "1");
    gmail.searchParams.set("to", address);
    if (subject) gmail.searchParams.set("su", subject);
    const outlook = new URL("https://outlook.live.com/mail/0/deeplink/compose");
    outlook.searchParams.set("to", address);
    if (subject) outlook.searchParams.set("subject", subject);
    const system = `mailto:${address}${subject ? "?subject=" + encodeURIComponent(subject) : ""}`;
    return `<section class="email-contact" aria-labelledby="email-contact-heading">
      <h2 id="email-contact-heading">Kontakt e-mail</h2><p><strong>${e(address)}</strong></p>
      <div class="node-actions">
        <a class="node-action-link" href="${e(gmail.href)}" target="_blank" rel="noopener noreferrer" data-email-method="gmail">Gmail w przeglądarce</a>
        <a class="node-action-link" href="${e(outlook.href)}" target="_blank" rel="noopener noreferrer" data-email-method="outlook">Outlook w przeglądarce</a>
        <button class="node-action-link" type="button" data-copy-email>Skopiuj adres</button>
        <a class="node-action-link" href="${e(system)}" data-email-method="system">Aplikacja pocztowa w systemie</a>
      </div><p data-email-copy-status role="status" aria-live="polite"></p>
    </section>`;
  }

  function renderContact(e) {
    return `<section class="local-form-section" aria-labelledby="contact-form-heading">
      <div class="section-toolbar"><h2 id="contact-form-heading">Kontakt z klubem</h2><span class="editorial-badge">Makieta · bez wysyłki</span></div>
      <form data-local-form="contact">
        <div class="form-grid">
          <label for="contact-name">Imię i nazwisko<input id="contact-name" name="name" autocomplete="name" value="${e(draft.contact.name || "")}" required></label>
          <label for="contact-email">Adres e-mail<input id="contact-email" name="email" type="email" autocomplete="email" value="${e(draft.contact.email || "")}" required></label>
        </div>
        <label for="contact-topic">Temat<select id="contact-topic" name="topic">${source.contactTopics.map((topic) => `<option value="${e(topic.value)}" ${topic.value === contactTopic ? "selected" : ""}>${e(topic.label)}</option>`).join("")}</select></label>
        ${Object.entries(source.contactGroups).map(([topic, fields], group) => `<fieldset class="topic-fields" data-contact-panel="${e(topic)}" ${topic === contactTopic ? "" : "hidden disabled"}><legend>${e(source.contactTopics.find((item) => item.value === topic).label)}</legend><div class="form-grid">${fields.map((field, index) => contactField(field, `contact-group-${group}-${index}`, e, draft.contact)).join("")}</div></fieldset>`).join("")}
        <label for="contact-message">Wiadomość<textarea id="contact-message" name="message" rows="5" required>${e(draft.contact.message || "")}</textarea></label>
        <details class="feature-disclosure"><summary>Prywatność formularza</summary><p>Administratorem korespondencji kierowanej do klubu jest Rotary Klub Silesia, ul. Golfowa 2, Mikołów; kontakt: silesia@rotary.org.pl. Ta makieta nie wysyła formularza i nie zapisuje danych w localStorage, cookies ani na serwerze. Wpisy pozostają w pamięci bieżącej karty do jej przeładowania. Zasady obsługi korespondencji e-mail opisuje polityka prywatności klubu.</p><a href="https://rc-silesia.github.io/WEBSITE/privacy.html">Polityka prywatności korespondencji</a></details>
        <label class="check-field"><input name="privacy" type="checkbox" ${draft.contact.privacy ? "checked" : ""} required>Zapoznałem się z informacją o makiecie i prywatności.</label>
        <label class="check-field"><input name="updates" type="checkbox" ${draft.contact.updates ? "checked" : ""}>Interesują mnie informacje o wydarzeniach i projektach (pole demonstracyjne).</label>
        <div class="node-actions"><button class="node-action-link" type="submit">Sprawdź zgłoszenie</button><button type="reset" class="plain-button">Wyczyść formularz</button></div>
        <p data-contact-status role="status" aria-live="polite"></p>
      </form>
    </section>`;
  }

  function payField(kind, name, label, type, e, options) {
    const key = `${kind}-${name}`;
    const value = draft.support[key] || "";
    if (options) return `<label for="${key}">${label}<select id="${key}" name="${key}">${options.map((option) => `<option value="${e(option)}" ${option === value ? "selected" : ""}>${e(option)}</option>`).join("")}</select></label>`;
    return `<label for="${key}">${label}<input id="${key}" name="${key}" type="${type}" value="${e(value)}" ${type === "number" ? 'min="0.01" step="0.01" inputmode="decimal"' : ""} ${name === "person" || name === "amount" || name === "event" ? "required" : ""}></label>`;
  }

  function bankDetails(e, id = "account") {
    return `<details class="feature-disclosure bank-details"><summary>Przelew tradycyjny · dane bankowe</summary><dl><dt>Odbiorca</dt><dd>${e(source.bank.recipient)}</dd><dt>Numer konta</dt><dd class="bank-number">${e(source.bank.number)}</dd><dt>Bank</dt><dd>${e(source.bank.bank)}</dd></dl><p class="material-note">${e(source.bank.status)}</p><button class="node-action-link" type="button" data-copy-account="${id}">Kopiuj numer konta</button><p id="${id}-copy-status" role="status"></p></details>`;
  }

  function renderSupport(e) {
    const amountOptions = ["50", "100", "250", "500", "other"];
    return `<section class="support-module"><div class="feature-tabs" role="tablist" aria-label="Rodzaj wpłaty">${Object.entries(supportTabs).map(([kind, label]) => `<button role="tab" type="button" id="support-tab-${kind}" aria-controls="support-panel-${kind}" aria-selected="${kind === supportKind}" tabindex="${kind === supportKind ? "0" : "-1"}" data-support-kind="${kind}">${label}</button>`).join("")}</div>
      <p class="material-note">Makieta bez transakcji. Dane nie są wysyłane ani zapisywane; kwoty szybkiego wyboru są demonstracyjne. Składka nie jest darowizną.</p>
      ${Object.entries(supportTabs).map(([kind, label]) => `<section role="tabpanel" id="support-panel-${kind}" aria-labelledby="support-tab-${kind}" ${kind === supportKind ? "" : "hidden"}><h2>${label}</h2><form data-local-form="${kind}">
        ${kind === "donation" ? `<div class="amount-options" role="group" aria-label="Kwota darowizny">${amountOptions.map((amount) => `<button type="button" data-amount="${amount}" aria-pressed="${donationAmount === amount}">${amount === "other" ? "Inna kwota" : amount + " zł"}</button>`).join("")}</div><div class="other-amount" ${donationAmount === "other" ? "" : "hidden"}>${payField(kind, "amount", "Inna kwota (zł)", "number", e)}</div>${payField(kind, "purpose", "Cel darowizny", "select", e, ["Cele statutowe RC Silesia", "ROTARY for PLANET", "Edukacja", "Wsparcie młodzieży", "Inny / do ustalenia"])}` : payField(kind, "amount", "Kwota (zł)", "number", e)}
        <div class="form-grid">${payField(kind, "person", kind === "membership" ? "Imię i nazwisko członka" : "Osoba lub firma", "text", e)}${kind === "membership" ? payField(kind, "period", "Okres", "select", e, ["Miesiąc", "Kwartał", "Rok rotariański"]) : payField(kind, "email", "Adres e-mail (opcjonalnie)", "email", e)}</div>
        ${kind === "membership" ? payField(kind, "fee", "Rodzaj opłaty", "select", e, ["Składka członkowska", "Opłata wpisowa", "Inna opłata klubowa"]) : kind === "event" ? payField(kind, "event", "Nazwa wydarzenia lub projektu", "text", e) : payField(kind, "address", "Adres (opcjonalnie)", "text", e)}
        ${kind === "event" ? payField(kind, "notes", "Uwagi do wpłaty (opcjonalnie)", "text", e) : ""}
        <p class="material-note">Regulamin płatności, procedura zwrotów i zatwierdzone informacje RODO muszą być przyjęte przed uruchomieniem operatora online.</p>
        <button type="submit" class="node-action-link">${kind === "membership" ? "Przygotuj tytuł składki" : "Przygotuj instrukcję wpłaty"}</button>
        <div class="payment-instruction" data-instruction="${kind}" hidden><h3>Instrukcja wpłaty · wersja robocza</h3><p data-instruction-amount></p><label for="title-${kind}">Tytuł przelewu<textarea id="title-${kind}" rows="3" readonly></textarea></label><button type="button" class="node-action-link" data-copy-title="${kind}">Kopiuj tytuł</button><p role="status" data-payment-status="${kind}"></p><p class="material-note">${e(source.bank.status)} Płatność nie została zrealizowana.</p></div>
      </form></section>`).join("")}
      ${bankDetails(e, "support-account")}
      <details class="feature-disclosure"><summary>Przelewy24 · przyszła integracja</summary><p>Rekomendowany w pierwotnym projekcie operator nie jest połączony z tą stroną. Docelowe metody obejmują BLIK, szybkie przelewy, kartę, Apple Pay i Google Pay. Integracja API, raporty i eksporty dla księgowości wymagają osobnego wdrożenia i decyzji Zarządu.</p></details>
      <details class="feature-disclosure"><summary>Warunki uruchomienia płatności online</summary><ul>${["Regulamin płatności", "Polityka prywatności i klauzula RODO", "Procedura zwrotów i reklamacji", "Rozdzielenie darowizn, składek i wpłat wydarzeniowych", "Zasady potwierdzeń e-mail ustalone z księgowością", "Eksport wpłat dla Skarbnika", "Konfiguracja operatora Przelewy24", "Zgoda Zarządu"].map((item) => `<li>${item}</li>`).join("")}</ul></details>
    </section>`;
  }

  function titleFor(kind, values) {
    const name = values[`${kind}-person`] || "imię i nazwisko";
    if (kind === "membership") return `${values[`${kind}-fee`]} — ${name} — ${values[`${kind}-period`]}`;
    if (kind === "event") return `Wpłata na wydarzenie / partnerstwo — ${values[`${kind}-event`]} — ${name}`;
    return `Darowizna — ${values[`${kind}-purpose`]} — ${name}`;
  }

  function swipeStep(start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    return Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25 && end.time - start.time < 900 ? (dx < 0 ? 1 : -1) : 0;
  }

  function safeSlides() {
    return source.carousel.slides.filter((slide) => slide.type !== "photo" || slide.consent?.status === "approved").flatMap((slide) =>
      slide.gallery?.length > 1 ? slide.gallery.map((image, index) => ({ ...slide, id: `${slide.id}-${index + 1}`, sourceSlideId: slide.id, title: `${slide.title} · ${index + 1}`, gallery: [image] })) : [slide]
    );
  }
  function slideImage(image, e, caption) {
    const path = `assets/img/${(image.src || image.webp).split("/").pop()}`;
    return `<figure><img src="${e(safe.localAsset(path))}" width="${safe.dimension(image.width)}" height="${safe.dimension(image.height)}" alt="${e(image.alt)}"><figcaption>${e(caption || image.alt)}</figcaption></figure>`;
  }

  function carouselSlide(e) {
    const slides = safeSlides();
    const slide = slides[carouselIndex];
    const media = slide.type === "photo" ? slideImage(slide.image, e, slide.caption)
      : slide.video ? `<video controls playsinline preload="metadata" aria-label="${e(slide.video.label)}"><source src="${e(safe.localAsset(materials.video))}" type="video/mp4"></video><p class="material-note">${e(slide.video.caption)}</p>`
      : `<div class="carousel-gallery">${(slide.gallery || []).map((image) => slideImage(image, e)).join("")}</div>`;
    const [target, label] = carouselTarget(slide);
    return `<div class="carousel-slide" role="group" aria-roledescription="slajd" aria-label="${carouselIndex + 1} z ${slides.length}"><h2>${e(slide.title)}</h2>${slide.text ? `<p>${e(slide.text)}</p>` : ""}${media}<a class="node-action-link" href="#${target}" data-action="navigate" data-node-id="${target}">${e(label)}</a></div>`;
  }

  function carouselTarget(slide) {
    const targets = {
      intro: ['about', 'Poznaj klub'], planet: ['rotary-for-planet', 'Zobacz program'],
      'youth-2026': ['rye', 'Zobacz RYE'], 'raymundo-farewell-photo': ['rye', 'Wymiana młodzieży RYE'],
      'sob-agreement-photo': ['partners', 'Partnerstwo RC Silesia i ŚOB ZS'], 'peace-pole-photo': ['gallery', 'Galeria działań']
    };
    return targets[slide.sourceSlideId || slide.id] || ['events', 'Zobacz wydarzenia'];
  }

  function renderCarousel(e) {
    const slides = safeSlides();
    if (!slides.length) return '<p role="status">Brak materiałów dopuszczonych do roboczego pokazu.</p>';
    carouselIndex %= slides.length;
    return `<section class="club-carousel" aria-label="RC Silesia w działaniu" aria-roledescription="karuzela"><div class="carousel-controls"><button type="button" data-carousel-step="-1" aria-label="Poprzedni slajd" title="Poprzedni slajd">←</button><span data-carousel-count role="status">${carouselIndex + 1} / ${slides.length}</span><button type="button" data-carousel-step="1" aria-label="Następny slajd" title="Następny slajd">→</button><button type="button" data-carousel-play aria-pressed="false">Uruchom pokaz</button></div><div data-carousel-stage>${carouselSlide(e)}</div><p class="material-note">Materiały źródłowego stagingu. Publikacja produkcyjna wymaga akceptacji klubu i potwierdzenia praw do wizerunku, w tym zgód opiekunów osób niepełnoletnich.</p></section>`;
  }

  function render(id, state, e, existing) {
    if (id === "contact") return renderMailContact(e) + renderContact(e);
    if (id === "contact-meeting") return renderMailContact(e, "Spotkanie RC Silesia");
    if (id === "support") return renderSupport(e);
    if (id === "formal-data") return `${bankDetails(e, "formal-account")}${existing}`;
    if (id === "home") return renderCarousel(e) + `<section class="home-next"><h2>Z kalendarium</h2>${materials.events.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map((item) => `<a href="#events" data-action="navigate" data-node-id="events"><time datetime="${item.date}">${item.date.split("-").reverse().join(".")}</time><strong>${e(item.title)}</strong></a>`).join("")}</section>`;
    return existing;
  }

  function setTabs(scope, name, focus) {
    if (!(name in supportTabs)) return;
    supportKind = name;
    scope.querySelectorAll('[role="tab"][data-support-kind]').forEach((tab) => {
      const active = tab.dataset.supportKind === name;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    scope.querySelectorAll('[role="tabpanel"]').forEach((panel) => { panel.hidden = panel.id !== `support-panel-${name}`; });
  }

  async function copy(text, status) {
    if (!status) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      status.textContent = "Skopiowano do schowka.";
    } catch {
      status.textContent = `Skopiuj ręcznie: ${text}`;
    }
  }

  function mount(scope, id, e) {
    scope.querySelector('[data-copy-email]')?.addEventListener('click', () =>
      copy('silesia@rotary.org.pl', scope.querySelector('[data-email-copy-status]')));
    const contact = scope.querySelector('[data-local-form="contact"]');
    if (contact) {
      contact.querySelector('#contact-topic').addEventListener('change', (event) => {
        contactTopic = event.target.value;
        contact.querySelectorAll('[data-contact-panel]').forEach((panel) => {
          const enabled = panel.dataset.contactPanel === contactTopic;
          panel.hidden = !enabled;
          panel.disabled = !enabled;
        });
      });
      contact.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!contact.reportValidity()) return;
        contact.querySelector('[data-contact-status]').textContent = 'Zgłoszenie jest kompletne w makiecie. Nic nie zostało wysłane. Kontakt z klubem: silesia@rotary.org.pl.';
      });
      contact.addEventListener('reset', () => {
        draft.contact = {};
        contact.querySelector('[data-contact-status]').textContent = '';
        setTimeout(() => {
          for (const field of contact.elements) {
            if (field.type === 'checkbox') field.checked = false;
            else if (field.tagName !== 'SELECT' && field.name) field.value = '';
          }
          contact.querySelector('#contact-topic').dispatchEvent(new Event('change', { bubbles: true }));
        }, 0);
      });
    }
    scope.querySelectorAll('[data-copy-account]').forEach((button) => button.addEventListener('click', () => copy(source.bank.number.replace(/\s/g, ''), scope.querySelector(`#${button.dataset.copyAccount}-copy-status`))));
    scope.querySelectorAll('[data-support-kind][role="tab"]').forEach((tab, index, tabs) => {
      tab.addEventListener('click', () => setTabs(scope, tab.dataset.supportKind, false));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        setTabs(scope, tabs[next].dataset.supportKind, true);
      });
    });
    scope.querySelectorAll('[data-amount]').forEach((button) => button.addEventListener('click', () => {
      donationAmount = button.dataset.amount;
      scope.querySelectorAll('[data-amount]').forEach((tile) => tile.setAttribute('aria-pressed', String(tile === button)));
      const other = scope.querySelector('.other-amount');
      other.hidden = donationAmount !== 'other';
      other.querySelector('input').required = donationAmount === 'other';
      other.querySelector('input').disabled = donationAmount !== 'other';
      scope.querySelector('[data-instruction="donation"]').hidden = true;
      if (donationAmount === 'other') other.querySelector('input').focus();
    }));
    const otherAmount = scope.querySelector('.other-amount input');
    if (otherAmount) { otherAmount.required = donationAmount === 'other'; otherAmount.disabled = donationAmount !== 'other'; }
    scope.querySelectorAll('form[data-local-form]:not([data-local-form="contact"])').forEach((form) => {
      const kind = form.dataset.localForm;
      const instruction = form.querySelector('[data-instruction]');
      form.addEventListener('input', () => { instruction.hidden = true; });
      form.addEventListener('change', () => { instruction.hidden = true; });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const values = Object.fromEntries(new FormData(form));
        const amount = kind === 'donation' && donationAmount !== 'other' ? donationAmount : values[`${kind}-amount`];
        if (!(Number(amount) > 0) || !Number.isFinite(Number(amount))) return;
        instruction.querySelector('[data-instruction-amount]').textContent = `Kwota: ${new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(Number(amount))}`;
        instruction.querySelector('textarea').value = titleFor(kind, values);
        instruction.hidden = false;
      });
      form.querySelector('[data-copy-title]').addEventListener('click', () => copy(instruction.querySelector('textarea').value, instruction.querySelector('[data-payment-status]')));
    });

    const carousel = scope.querySelector('.club-carousel');
    if (carousel) {
      const stage = carousel.querySelector('[data-carousel-stage]');
      const play = carousel.querySelector('[data-carousel-play]');
      const stop = () => { stopCarousel(); play.textContent = 'Uruchom pokaz'; play.setAttribute('aria-pressed', 'false'); };
      let detachVideo = () => {};
      const clearAdvance = () => {
        if (carouselTimer !== null) clearTimeout(carouselTimer);
        carouselTimer = null;
      };
      const schedule = () => {
        clearAdvance();
        const video = stage.querySelector('video');
        // Keep the requested show running, but never replace a film during playback.
        if (!carouselPlaying || document.hidden || !carousel.isConnected || video && !video.paused && !video.ended && !video.error) return;
        carouselTimer = setTimeout(() => { carouselTimer = null; go(1, false); }, 8000);
      };
      const bindVideo = () => {
        const video = stage.querySelector('video');
        if (!video) return;
        const ended = () => { if (carouselPlaying && !document.hidden) go(1, false); };
        const events = { play: schedule, pause: schedule, error: schedule, seeking: clearAdvance, seeked: schedule, ended };
        for (const [name, handler] of Object.entries(events)) video.addEventListener(name, handler);
        detachVideo = () => {
          for (const [name, handler] of Object.entries(events)) video.removeEventListener(name, handler);
          detachVideo = () => {};
        };
      };
      const go = (step, manual = true) => {
        clearAdvance();
        detachVideo();
        stage.querySelectorAll('video').forEach((video) => video.pause());
        if (manual) stop();
        carouselIndex = (carouselIndex + step + safeSlides().length) % safeSlides().length;
        stage.innerHTML = carouselSlide(e);
        carousel.querySelector('[data-carousel-count]').textContent = `${carouselIndex + 1} / ${safeSlides().length}`;
        bindVideo();
        schedule();
      };
      bindVideo();
      document.addEventListener('visibilitychange', schedule);
      carouselCleanup = () => {
        document.removeEventListener('visibilitychange', schedule);
        detachVideo();
        stage.querySelectorAll('video').forEach((video) => video.pause());
      };
      carousel.querySelectorAll('[data-carousel-step]').forEach((button) => button.addEventListener('click', () => go(Number(button.dataset.carouselStep))));
      play.addEventListener('click', () => {
        if (carouselPlaying) return stop();
        carouselPlaying = true;
        play.textContent = 'Pauza';
        play.setAttribute('aria-pressed', 'true');
        schedule();
      });
      carousel.addEventListener('focusin', (event) => { if (event.target !== play && event.target.matches(':focus-visible')) stop(); });
      carousel.addEventListener('keydown', (event) => {
        if (event.target.closest('video, input, select, textarea, a')) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); go(event.key === 'ArrowRight' ? 1 : -1); }
      });
      let touch = null;
      carousel.addEventListener('touchstart', (event) => {
        if (event.touches.length !== 1 || event.target.closest('button, a, video, input, textarea, select')) { touch = null; return; }
        touch = { x: event.touches[0].clientX, y: event.touches[0].clientY, time: Date.now() };
      }, { passive: true });
      carousel.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
      carousel.addEventListener('touchend', (event) => {
        if (!touch || event.changedTouches.length !== 1) return;
        const step = swipeStep(touch, { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY, time: Date.now() });
        if (step) go(step);
        touch = null;
      }, { passive: true });
      let pointer = null;
      carousel.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch') return;
        if (event.button !== 0 || event.target.closest('button, a, video, input, textarea, select')) return;
        pointer = { x: event.clientX, y: event.clientY, time: Date.now() };
        carousel.setPointerCapture(event.pointerId);
      });
      carousel.addEventListener('pointercancel', () => { pointer = null; });
      carousel.addEventListener('pointerup', (event) => {
        if (!pointer) return;
        const step = swipeStep(pointer, { x: event.clientX, y: event.clientY, time: Date.now() });
        pointer = null;
        if (step) go(step);
      });
    }
    scope.querySelectorAll('a[download][href*="newsletter.html"]').forEach((link) => link.addEventListener('click', (event) => {
      event.preventDefault();
      const html = window.RCS_CLUB.newsletterDocument(e);
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'newsletter-rc-silesia-2026-05-27.html';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }));
  }

  if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
    const top = document.querySelector('.back-to-top');
    if (!top) return;
    const update = () => { top.hidden = window.scrollY < 450; };
    window.addEventListener('scroll', update, { passive: true });
    top.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      document.querySelector('#main')?.focus({ preventScroll: true });
    });
    update();
  });

  window.RCS_INTERACTIVE = { extend, route, render, mount, beforeRender, titleFor, safeSlides, swipeStep, carouselTarget };
})();
