(function () {
  "use strict";
  const disclosures = new Map();
  function disclosureKey(item) {
    const eventTitle = item.closest('.event-item')?.querySelector('h2')?.textContent || '';
    return `${eventTitle}|${item.querySelector('summary')?.textContent || ''}`;
  }
  function rememberView(scope) {
    const id = scope.dataset.viewId;
    if (!id) return;
    const values = disclosures.get(id) || new Map();
    scope.querySelectorAll('details').forEach((item) => values.set(disclosureKey(item), item.open));
    disclosures.set(id, values);
  }
  function restoreView(scope, id) {
    scope.dataset.viewId = id;
    const values = disclosures.get(id);
    if (!values) return;
    scope.querySelectorAll('details').forEach((item) => {
      const key = disclosureKey(item);
      if (values.has(key)) item.open = values.get(key);
    });
  }
  window.RCS_EXPERIENCE = { rememberView, restoreView };
  document.addEventListener('DOMContentLoaded', () => {
    const notice = document.querySelector('#privacyNotice');
    if (!notice) return;
    let acknowledged = false;
    try { acknowledged = localStorage.getItem('rcs.privacyNotice.acknowledged') === '1'; } catch { /* Notice remains available without storage. */ }
    notice.hidden = acknowledged;
    notice.querySelector('[data-acknowledge-privacy]').addEventListener('click', () => {
      try { localStorage.setItem('rcs.privacyNotice.acknowledged', '1'); } catch { /* Acknowledgement still closes this notice. */ }
      notice.hidden = true;
      document.querySelector('.club-footer a')?.focus();
    });
  });
})();
