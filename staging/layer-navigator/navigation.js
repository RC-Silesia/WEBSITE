(function () {
  "use strict";
  const marker = 'rcs-navigator';
  const scrollKey = 'rcs.navigator.scroll.v1';
  function entryDepth(entry, nodeId, pathname) {
    return entry?.kind === marker && entry.nodeId === nodeId && entry.pathname === pathname && Number.isInteger(entry.depth) && entry.depth >= 0 ? entry.depth : 0;
  }
  function owned(entry) {
    return entry?.kind === marker && entry.pathname === location.pathname && Number.isInteger(entry.depth) && entry.depth >= 0;
  }
  function initialize() { history.scrollRestoration = 'manual'; }
  function saveScroll(nodeId, y) {
    if (!nodeId || !Number.isFinite(y)) return;
    try {
      const positions = JSON.parse(sessionStorage.getItem(scrollKey) || '{}');
      positions[nodeId] = Math.max(0, y);
      sessionStorage.setItem(scrollKey, JSON.stringify(positions));
    } catch { /* Storage restrictions must not prevent navigation. */ }
  }
  function readScroll(nodeId) {
    try {
      const positions = JSON.parse(sessionStorage.getItem(scrollKey) || '{}');
      return typeof positions[nodeId] === 'number' && Number.isFinite(positions[nodeId]) ? Math.max(0, positions[nodeId]) : 0;
    } catch { return 0; }
  }
  function commit(nodeId, options = {}) {
    const previous = history.state;
    const wasOwned = owned(previous);
    if (options.fromBrowser) {
      if (!wasOwned || previous.nodeId !== nodeId) history.replaceState({ kind: marker, nodeId, pathname: location.pathname, depth: 0 }, '', `#${nodeId}`);
    } else if (options.initial) {
      history.replaceState({ kind: marker, nodeId, pathname: location.pathname, depth: wasOwned ? previous.depth : 0 }, '', `#${nodeId}`);
    } else if (location.hash !== `#${nodeId}`) {
      history.pushState({ kind: marker, nodeId, pathname: location.pathname, depth: (wasOwned ? previous.depth : 0) + 1 }, '', `#${nodeId}`);
    } else if (!wasOwned) {
      history.replaceState({ kind: marker, nodeId, pathname: location.pathname, depth: 0 }, '', `#${nodeId}`);
    }
    return { depth: entryDepth(history.state, nodeId, location.pathname), restoreScroll: Boolean(options.fromBrowser || options.initial && wasOwned) };
  }
  function back() { if (owned(history.state) && history.state.depth > 0) history.back(); }
  window.RCS_NAV = { initialize, commit, saveScroll, readScroll, back, entryDepth };
})();
